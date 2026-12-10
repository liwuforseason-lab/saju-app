import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkResultSize, jsonError, readJsonBody, requireUser } from "@/lib/api";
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

  const pointedId = metadataProfileId(auth.user.user_metadata);
  if (pointedId) {
    const pointed = await findProfileById(auth.supabase, auth.user.id, pointedId);
    if (pointed) {
      return NextResponse.json({ saju: profileToSaju(pointed), source: "pointer" });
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
  return NextResponse.json({
    saju: profile ? profileToSaju(profile) : null,
    source: profile ? "profile" : "none",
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
  const { error: metaError } = await auth.supabase.auth.updateUser({
    data: {
      my_profile_id: profile.id,
      my_saju: birth,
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
  });
}
