import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkResultSize, jsonError, readJsonBody, requireUser } from "@/lib/api";
import {
  deleteSavedDataForUser,
  EXPIRES_AT_KEY,
  purgeExpiredUser,
  RETENTION_DAYS,
  RETENTION_EXPIRED_MESSAGE,
  RETENTION_MS,
  retentionDateLabel,
  retentionExpiry,
  retentionOf,
  SAVED_AT_KEY,
} from "@/lib/retention";
import { computeSaju } from "@/lib/saju";
import type { SajuProfileRow } from "@/lib/db-types";
import { asString, isRecord, normalizeBirth, type NormalizedBirth } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * /api/my-saju — 로그인한 계정의 "내 사주" 하나.
 *
 * 저장 위치는 두 곳입니다.
 *  1) auth 사용자 metadata(my_profile_id · my_saju): 기기와 상관없이 따라다니는 포인터
 *  2) saju_profiles 행: 마이페이지 목록·궁합 등에서 쓰는 실제 프로필
 * 로그인하지 않았으면 401 이고, 어떤 경우에도 다른 사람의 사주는 내려가지 않습니다.
 */

function profileToSaju(profile: SajuProfileRow) {
  return {
    name: profile.name === "나" ? "" : profile.name,
    gender: profile.gender,
    calendar: profile.calendar,
    leap: profile.is_leap_month,
    year: profile.birth_year,
    month: profile.birth_month,
    day: profile.birth_day,
    timeIndex: profile.birth_time_index,
    profileId: profile.id,
  };
}

function retentionPayload(metadata: unknown) {
  const info = retentionOf(metadata);
  return {
    days: RETENTION_DAYS,
    savedAt: info.savedAt,
    expiresAt: info.expiresAt,
    expiresLabel: retentionDateLabel(info.expiresAt),
    daysLeft: info.daysLeft,
  };
}

function metadataProfileId(metadata: unknown): string | null {
  if (!isRecord(metadata)) return null;
  const value = metadata.my_profile_id;
  return typeof value === "string" && value ? value : null;
}

async function findProfileById(
  supabase: SupabaseClient,
  userId: string,
  id: string,
): Promise<SajuProfileRow | null> {
  const { data } = await supabase
    .from("saju_profiles")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  return (data as SajuProfileRow | null) ?? null;
}

/** GET — 로그인한 계정의 기본 사주 */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { supabase, user } = auth;

  /**
   * 예전에 저장해 둔 계정은 만료 시각 기록이 없습니다.
   * 그런 경우 프로필의 마지막 저장 시각(updated_at)을 기준으로 30일을 계산해 두고,
   * 이미 지났으면 지금 정리합니다. (정책 시작 전 데이터도 같은 규칙 적용)
   */
  async function anchorIfMissing(profile: SajuProfileRow): Promise<Response | null> {
    const info = retentionOf(user.user_metadata);
    if (info.expiresAt) return null;

    const anchor = Date.parse(profile.updated_at || profile.created_at);
    if (!Number.isFinite(anchor)) return null;
    const expires = anchor + RETENTION_MS;

    if (expires <= Date.now()) {
      await purgeExpiredUser(user, supabase).catch(() => null);
      await supabase.auth.signOut().catch(() => null);
      return NextResponse.json(
        { error: "retention_expired", message: RETENTION_EXPIRED_MESSAGE },
        { status: 401 },
      );
    }

    const savedAtIso = new Date(anchor).toISOString();
    const expiresIso = new Date(expires).toISOString();
    try {
      await supabase.auth.updateUser({
        data: { [SAVED_AT_KEY]: savedAtIso, [EXPIRES_AT_KEY]: expiresIso },
      });
      user.user_metadata = {
        ...(user.user_metadata && typeof user.user_metadata === "object" ? user.user_metadata : {}),
        [SAVED_AT_KEY]: savedAtIso,
        [EXPIRES_AT_KEY]: expiresIso,
      };
    } catch {
      /* 다음 저장 때 다시 기록됩니다. */
    }
    return null;
  }

  const pointedId = metadataProfileId(user.user_metadata);
  if (pointedId) {
    const pointed = await findProfileById(supabase, user.id, pointedId);
    if (pointed) {
      const expired = await anchorIfMissing(pointed);
      if (expired) return expired;
      return NextResponse.json({
        saju: profileToSaju(pointed),
        source: "pointer",
        retention: retentionPayload(user.user_metadata),
      });
    }
  }

  // 포인터가 없거나 지워졌으면 가장 최근에 저장한 '나' 프로필로 대신합니다.
  const { data } = await auth.supabase
    .from("saju_profiles")
    .select("*")
    .eq("user_id", auth.user.id)
    .eq("relation", "self")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const profile = (data as SajuProfileRow | null) ?? null;
  if (profile) {
    const expired = await anchorIfMissing(profile);
    if (expired) return expired;
  }
  return NextResponse.json({
    saju: profile ? profileToSaju(profile) : null,
    source: profile ? "profile" : "none",
    retention: retentionPayload(user.user_metadata),
  });
}

function birthKey(birth: NormalizedBirth): string {
  return [
    birth.calendar,
    birth.leap ? "leap" : "",
    birth.year,
    birth.month,
    birth.day,
    birth.timeIndex,
    birth.gender,
  ].join("|");
}

/**
 * PUT — 지금 보고 있는 사주를 내 기본 사주로 저장(이미 있으면 갱신).
 * body: { input, result?, summary?, withReading? }
 */
export async function PUT(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  if (!isRecord(body)) {
    return jsonError(400, "invalid_body", "저장할 내용을 읽지 못했어요.");
  }

  const birth = normalizeBirth(body.input);
  if (!birth) {
    return jsonError(400, "invalid_birth", "생년월일을 다시 확인해 주세요.");
  }

  try {
    computeSaju({
      name: birth.name,
      gender: birth.gender,
      calendar: birth.calendar,
      leap: birth.leap,
      year: birth.year,
      month: birth.month,
      day: birth.day,
      timeIndex: birth.timeIndex,
    });
  } catch (caught) {
    return jsonError(
      400,
      "invalid_birth",
      caught instanceof Error ? caught.message : "생년월일을 다시 확인해 주세요.",
    );
  }

  const result = isRecord(body.result) ? body.result : null;
  if (result) {
    const sizeError = checkResultSize(result);
    if (sizeError) return sizeError;
  }

  const profileFields = {
    name: birth.name || "나",
    relation: "self" as const,
    gender: birth.gender,
    calendar: birth.calendar,
    is_leap_month: birth.leap,
    birth_year: birth.year,
    birth_month: birth.month,
    birth_day: birth.day,
    birth_time_index: birth.timeIndex,
  };

  // 1) 이미 내 사주로 지정된 프로필이 있으면 그 자리에서 갱신합니다.
  const pointedId = metadataProfileId(auth.user.user_metadata);
  let profile: SajuProfileRow | null = pointedId
    ? await findProfileById(auth.supabase, auth.user.id, pointedId)
    : null;

  if (profile) {
    const { data, error } = await auth.supabase
      .from("saju_profiles")
      .update(profileFields)
      .eq("id", profile.id)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();
    if (error || !data) {
      return jsonError(500, "profile_update_failed", "내 사주를 저장하지 못했어요.");
    }
    profile = data as SajuProfileRow;
  } else {
    // 2) 같은 생년월일의 프로필이 이미 있으면 새로 만들지 않습니다.
    const { data: existing } = await auth.supabase
      .from("saju_profiles")
      .select("*")
      .eq("user_id", auth.user.id)
      .eq("calendar", birth.calendar)
      .eq("birth_year", birth.year)
      .eq("birth_month", birth.month)
      .eq("birth_day", birth.day)
      .eq("birth_time_index", birth.timeIndex)
      .eq("gender", birth.gender)
      .order("updated_at", { ascending: false })
      .limit(1);
    const reuse = ((existing ?? []) as SajuProfileRow[])[0] ?? null;

    if (reuse) {
      profile = reuse;
    } else {
      const { data, error } = await auth.supabase
        .from("saju_profiles")
        .insert({ user_id: auth.user.id, ...profileFields })
        .select("*")
        .single();
      if (error || !data) {
        return jsonError(500, "profile_create_failed", "내 사주를 저장하지 못했어요.");
      }
      profile = data as SajuProfileRow;
    }
  }

  // 3) 다음에 어느 기기에서 로그인해도 이 사주를 찾도록 계정 metadata 에 표시합니다.
  const savedAt = new Date();
  const expiresAt = retentionExpiry(savedAt.getTime());
  const { error: metaError } = await auth.supabase.auth.updateUser({
    data: {
      my_profile_id: profile.id,
      my_saju: birth,
      [SAVED_AT_KEY]: savedAt.toISOString(),
      [EXPIRES_AT_KEY]: expiresAt,
    },
  });
  if (metaError) {
    // metadata 갱신이 실패해도 프로필은 남습니다. 다음 저장 때 다시 시도합니다.
    console.warn("my_saju metadata update failed", metaError.message);
  }

  // 4) 결과 화면에서 저장한 경우에만 '저장한 풀이'도 함께 남깁니다.
  let readingId: string | null = null;
  if (result) {
    const summary = asString(body.summary, 2000) ?? null;
    const title =
      asString(body.title, 80) ?? (birth.name ? `${birth.name} 님의 사주` : "나의 사주");
    const wantReading = body.withReading !== false;

    if (wantReading) {
      const { data: recent } = await auth.supabase
        .from("saju_readings")
        .select("id, input")
        .eq("user_id", auth.user.id)
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(5);

      const duplicate = ((recent ?? []) as { id: string; input: NormalizedBirth }[]).find(
        (row) => isRecord(row.input) && birthKey(row.input as unknown as NormalizedBirth) === birthKey(birth),
      );

      if (duplicate) {
        readingId = duplicate.id;
      } else {
        const { data: reading, error: readingError } = await auth.supabase
          .from("saju_readings")
          .insert({
            user_id: auth.user.id,
            profile_id: profile.id,
            kind: "basic",
            title,
            summary,
            input: birth,
            result,
            is_paid: false,
          })
          .select("id")
          .single();
        if (!readingError && reading) {
          readingId = (reading as { id: string }).id;
        }
      }
    }
  }

  return NextResponse.json({
    saju: profileToSaju(profile),
    profileId: profile.id,
    readingId,
    retention: {
      days: 30,
      savedAt: savedAt.toISOString(),
      expiresAt,
      expiresLabel: retentionDateLabel(expiresAt),
    },
  });
}

/**
 * DELETE — '저장 삭제' (즉시 삭제).
 * 저장한 사주·풀이·궁합 보드와 참여 기록을 서버에서 바로 지우고,
 * 계정의 저장 포인터를 비운 뒤 로그아웃합니다.
 * 지운 개수를 돌려주어 화면이 결과를 보여 줄 수 있게 합니다.
 */
export async function DELETE() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const deleted = await deleteSavedDataForUser(auth.user, auth.supabase);
    return NextResponse.json({
      ok: true,
      deleted,
      loggedOut: true,
      message: "저장한 사주·풀이·궁합 보드를 모두 지우고 로그아웃했어요.",
    });
  } catch (caught) {
    console.warn("delete saved data failed", caught);
    return jsonError(
      500,
      "delete_failed",
      "저장한 정보를 지우지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  }
}
