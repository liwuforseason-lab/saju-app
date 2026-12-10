import { NextResponse } from "next/server";
import { jsonError, readJsonBody } from "@/lib/api";
import { chemistryTag, type BoardRelation } from "@/lib/board";
import { Saju, computeSaju } from "@/lib/saju";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { asString, isRecord, normalizeBirth, oneOf } from "@/lib/validation";

export const dynamic = "force-dynamic";

const RELATIONS = ["family", "friend", "crush", "bias", "other"] as const;

/** 보드 하나에 쌓을 수 있는 최대 참여자 수 */
const MAX_ENTRIES = 200;

/**
 * 아주 가벼운 요청 제한 — 같은 인스턴스 안에서만 동작하는 안전장치입니다.
 * (스팸으로 보드가 넘치는 것만 막고, 정상 참여는 막지 않습니다.)
 */
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 12;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

interface BoardRowLike {
  id: string;
  user_id: string;
  share_slug: string;
  is_public: boolean;
  owner_name: string;
  owner_gender: "n" | "f" | "m";
  owner_calendar: "solar" | "lunar";
  owner_is_leap_month: boolean;
  owner_birth_year: number;
  owner_birth_month: number;
  owner_birth_day: number;
  owner_birth_time_index: number;
}

/**
 * POST /api/boards/invite/[slug]/entries
 * 초대 링크로 들어온 사람이 **로그인 없이** 자기 이름·생년월일만으로 참여합니다.
 * - 점수는 서버에서 만세력 엔진으로 다시 계산합니다(클라이언트 조작 방지).
 * - 로그인한 참여자라면 user_id 를 남겨 나중에 자기 항목을 지울 수 있게 합니다.
 *   (비로그인 참여 항목은 보드 주인이 지울 수 있습니다.)
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return jsonError(503, "supabase_not_configured", "참여 기능을 준비 중이에요.");
  }

  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`${ip}:${slug}`)) {
    return jsonError(
      429,
      "too_many_requests",
      "잠시 후 다시 시도해 주세요. 짧은 시간에 너무 많이 참여했어요.",
    );
  }

  const parsed = await readJsonBody(request, 20_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  if (!isRecord(body)) {
    return jsonError(400, "invalid_body", "참여 정보를 읽지 못했어요.");
  }

  const nickname = asString(body.nickname, 20);
  if (!nickname) {
    return jsonError(400, "invalid_nickname", "닉네임을 입력해 주세요.");
  }

  const birth = normalizeBirth(body.birth);
  if (!birth) {
    return jsonError(400, "invalid_birth", "생년월일을 다시 확인해 주세요.");
  }

  const relation: BoardRelation = oneOf(body.relation, RELATIONS) ?? "friend";

  const { data: boardData, error: boardError } = await admin
    .from("compatibility_boards")
    .select("*")
    .eq("share_slug", slug)
    .maybeSingle();

  if (boardError) {
    return jsonError(500, "read_failed", "보드를 불러오지 못했어요.");
  }

  const board = boardData as BoardRowLike | null;
  if (!board || !board.is_public) {
    return jsonError(
      404,
      "not_found",
      "초대 링크가 만료됐거나 비공개 보드예요. 링크를 다시 확인해 주세요.",
    );
  }

  // 이미 같은 이름·생년월일로 참여한 기록이 있으면 새로 만들지 않고 돌려줍니다.
  const { data: existing } = await admin
    .from("board_entries")
    .select("*")
    .eq("board_id", board.id)
    .eq("nickname", nickname)
    .eq("birth_year", birth.year)
    .eq("birth_month", birth.month)
    .eq("birth_day", birth.day)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ entry: existing, reused: true });
  }

  const { count } = await admin
    .from("board_entries")
    .select("id", { count: "exact", head: true })
    .eq("board_id", board.id);

  if ((count ?? 0) >= MAX_ENTRIES) {
    return jsonError(409, "board_full", "보드가 가득 찼어요. 주인에게 새 보드를 부탁해 주세요.");
  }

  // 로그인한 참여자라면 자기 계정을 연결합니다(없어도 참여 가능).
  const supabase = await getSupabaseServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  try {
    const me = computeSaju({
      name: board.owner_name,
      gender: board.owner_gender,
      calendar: board.owner_calendar,
      leap: board.owner_is_leap_month,
      year: board.owner_birth_year,
      month: board.owner_birth_month,
      day: board.owner_birth_day,
      timeIndex: board.owner_birth_time_index,
    });
    const partner = computeSaju({
      name: nickname,
      gender: birth.gender,
      calendar: birth.calendar,
      leap: birth.leap,
      year: birth.year,
      month: birth.month,
      day: birth.day,
      timeIndex: birth.timeIndex,
    });
    const compat = Saju.compatibility(me, partner);

    const { data, error } = await admin
      .from("board_entries")
      .insert({
        board_id: board.id,
        user_id: user?.id ?? null,
        nickname,
        relation,
        gender: birth.gender,
        calendar: birth.calendar,
        is_leap_month: birth.leap,
        birth_year: birth.year,
        birth_month: birth.month,
        birth_day: birth.day,
        birth_time_index: birth.timeIndex,
        compat_score: compat.score,
        compat_label: compat.label,
        compat_tag: chemistryTag(compat.score),
      })
      .select("*")
      .single();

    if (error || !data) {
      return jsonError(500, "create_failed", "보드에 참여하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }

    return NextResponse.json({ entry: data }, { status: 201 });
  } catch (caught) {
    return jsonError(
      400,
      "invalid_birth",
      caught instanceof Error ? caught.message : "생년월일을 다시 확인해 주세요.",
    );
  }
}
