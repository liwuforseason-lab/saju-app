import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireUser } from "@/lib/api";
import type { ProfileRelation } from "@/lib/db-types";
import { touchRetention } from "@/lib/retention";
import { asString, isRecord, normalizeBirth, oneOf } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * 관계 태그 — 화면의 본인·연인·가족·친구·기타.
 * DB 의 check 제약이 'lover'를 아직 모르는 경우(마이그레이션 전)에는 'other'로 저장하고
 * 화면 표시용 태그는 브라우저가 기억합니다. (lib/saju-profiles.ts)
 */
const RELATIONS = ["self", "lover", "family", "friend", "other"] as const;

/** relation check 위반(마이그레이션 전)인지 */
function isRelationConstraintError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "23514") return true;
  return /relation|check constraint/i.test(error.message ?? "");
}

/** GET /api/profiles — 내 사주·지인 사주 목록 (로그인한 본인 행만) */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("saju_profiles")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return jsonError(500, "read_failed", "사주 프로필을 불러오지 못했어요.");
  }

  return NextResponse.json({ profiles: data ?? [] });
}

/** POST /api/profiles — 새 프로필 추가 (내 사주/지인 사주) */
export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const parsed = await readJsonBody(request, 20_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  if (!isRecord(body)) {
    return jsonError(400, "invalid_body", "프로필 내용을 읽지 못했어요.");
  }

  const birth = normalizeBirth(body);
  if (!birth) {
    return jsonError(400, "invalid_birth", "생년월일을 다시 확인해 주세요.");
  }

  const relation: ProfileRelation = oneOf(body.relation, RELATIONS) ?? "self";
  const memo = asString(body.memo, 200);

  const record = {
    user_id: auth.user.id,
    name: birth.name || (relation === "self" ? "나" : "지인"),
    gender: birth.gender,
    calendar: birth.calendar,
    is_leap_month: birth.leap,
    birth_year: birth.year,
    birth_month: birth.month,
    birth_day: birth.day,
    birth_time_index: birth.timeIndex,
    memo,
  };

  let insertRelation: ProfileRelation = relation;
  let { data, error } = await auth.supabase
    .from("saju_profiles")
    .insert({ ...record, relation: insertRelation })
    .select("*")
    .single();

  // '연인'을 모르는 DB 라면 기타로 저장해 저장 자체는 실패하지 않게 합니다.
  if (error && relation === "lover" && isRelationConstraintError(error)) {
    insertRelation = "other";
    ({ data, error } = await auth.supabase
      .from("saju_profiles")
      .insert({ ...record, relation: insertRelation })
      .select("*")
      .single());
  }

  if (error || !data) {
    return jsonError(500, "create_failed", "프로필을 저장하지 못했어요.");
  }

  // '본인' 프로필은 하나만 남깁니다. (다른 본인 행은 기타로 내림)
  if (relation === "self") {
    await auth.supabase
      .from("saju_profiles")
      .update({ relation: "other" })
      .eq("user_id", auth.user.id)
      .eq("relation", "self")
      .neq("id", (data as { id: string }).id);
  }

  await touchRetention(auth.supabase);

  return NextResponse.json({ profile: data, storedRelation: insertRelation }, { status: 201 });
}
