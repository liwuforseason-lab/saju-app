import { NextResponse } from "next/server";
import { jsonError, readJsonBody } from "@/lib/api";
import {
  chemistryTag,
  ownerFromRow,
  birthFromEntryRow,
  type BoardRelation,
  type BoardRow,
  type BoardEntryRow,
} from "@/lib/board";
import { isSupabaseConfigured } from "@/lib/env";
import { computeSaju, Saju } from "@/lib/saju";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { asString, isRecord } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * 초대 링크 없이 보드 번호만으로 남의 보드를 여는 일이 없도록,
 * 주인이 아니면 반드시 그 보드의 초대 코드(share_slug)를 함께 받습니다.
 */
function boardInviteSlug(request: Request): string {
  const value = new URL(request.url).searchParams.get("invite") ?? "";
  return value.trim();
}

/** 손님에게는 생년월일·계정 아이디를 빼고, 계산이 끝난 궁합 결과만 보냅니다. */
function guestEntryView(board: BoardRow, rows: BoardEntryRow[]) {
  const me = computeSaju(ownerFromRow(board));
  return rows.map((row) => {
    let ganText = "";
    let zhiText = "";
    let advice: string[] = [];
    try {
      const partner = computeSaju(birthFromEntryRow(row));
      const compat = Saju.compatibility(me, partner);
      ganText = compat.ganText;
      zhiText = compat.zhiText;
      advice = compat.advice;
    } catch {
      /* 계산할 수 없는 예전 기록은 빈 설명으로 보냅니다. */
    }
    const score = row.compat_score ?? 0;
    return {
      id: row.id,
      nickname: row.nickname,
      relation: row.relation as BoardRelation,
      score,
      label: row.compat_label ?? "",
      tag: row.compat_tag ?? chemistryTag(score),
      ganText,
      zhiText,
      advice,
    };
  });
}

/**
 * GET /api/boards/:id
 * - 보드 주인(로그인): 보드 전체 + 참여자 원본
 * - 초대받은 손님(?invite=초대코드): 보드 이름·주인 요약 + 궁합 결과만 (생년월일 제외)
 * - 그 외: 403 — 번호만 아는 사람이 남의 보드를 열 수 없습니다.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) {
    return jsonError(
      503,
      "supabase_not_configured",
      "궁합 보드 저장 기능은 Supabase 연결 후 사용할 수 있어요.",
    );
  }

  const { id } = await params;
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return jsonError(503, "supabase_not_configured", "보드를 준비 중이에요.");
  }

  const supabase = await getSupabaseServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  const { data: boardData, error } = await admin
    .from("compatibility_boards")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return jsonError(500, "read_failed", "보드를 불러오지 못했어요.");
  }
  if (!boardData) {
    return jsonError(404, "not_found", "보드를 찾지 못했어요. 링크를 다시 확인해 주세요.");
  }

  const board = boardData as BoardRow;
  const isOwner = Boolean(user && user.id === board.user_id);
  const invite = boardInviteSlug(request);
  const viaInvite = Boolean(invite) && invite === board.share_slug && board.is_public;

  if (!isOwner && !viaInvite) {
    return jsonError(
      403,
      "owner_only",
      "이 보드는 주인만 볼 수 있어요. 초대 링크로 다시 들어와 주세요.",
    );
  }

  const { data: entryData, error: entriesError } = await admin
    .from("board_entries")
    .select("*")
    .eq("board_id", id)
    .order("compat_score", { ascending: false })
    .order("created_at", { ascending: true });

  if (entriesError) {
    return jsonError(500, "read_failed", "참여자 목록을 불러오지 못했어요.");
  }

  const rows = (entryData ?? []) as BoardEntryRow[];

  if (isOwner) {
    return NextResponse.json({
      board,
      entries: rows,
      isOwner: true,
      viewerId: user?.id ?? null,
    });
  }

  const me = computeSaju(ownerFromRow(board));
  return NextResponse.json({
    board: {
      id: board.id,
      title: board.title,
      share_slug: board.share_slug,
      owner_name: board.owner_name,
    },
    owner: {
      name: board.owner_name,
      dayGan: me.dayGan,
      animal: me.animal,
      emoji: me.ilgan.emoji,
    },
    entries: guestEntryView(board, rows),
    isOwner: false,
    viewerId: user?.id ?? null,
  });
}

/**
 * PATCH /api/boards/:id — 제목·공개 여부 수정 (주인만)
 * 내 사주(owner_*)는 바꿀 수 없습니다. 점수가 어긋나지 않게 하기 위함입니다.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) {
    return jsonError(503, "supabase_not_configured", "저장 기능을 준비 중이에요.");
  }

  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return jsonError(503, "supabase_not_configured", "저장 기능을 준비 중이에요.");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return jsonError(401, "unauthorized", "로그인이 필요해요.");
  }

  const parsed = await readJsonBody(request, 10_000);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  if (!isRecord(body)) {
    return jsonError(400, "invalid_body", "수정할 내용을 읽지 못했어요.");
  }

  const patch: Record<string, unknown> = {};
  if (body.title !== undefined) {
    patch.title = asString(body.title, 60) ?? "내 궁합 보드";
  }
  if (body.isPublic !== undefined) {
    patch.is_public = body.isPublic !== false;
  }
  if (Object.keys(patch).length === 0) {
    return jsonError(400, "empty_patch", "수정할 항목이 없어요.");
  }

  const { data, error } = await supabase
    .from("compatibility_boards")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) {
    return jsonError(500, "update_failed", "보드를 수정하지 못했어요.");
  }
  if (!data) {
    return jsonError(404, "not_found", "내 보드를 찾지 못했어요.");
  }

  return NextResponse.json({ board: data });
}

/** DELETE /api/boards/:id — 보드 삭제 (주인만, 참여자도 함께 삭제) */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) {
    return jsonError(503, "supabase_not_configured", "저장 기능을 준비 중이에요.");
  }

  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return jsonError(503, "supabase_not_configured", "저장 기능을 준비 중이에요.");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return jsonError(401, "unauthorized", "로그인이 필요해요.");
  }

  const { error, count } = await supabase
    .from("compatibility_boards")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return jsonError(500, "delete_failed", "보드를 삭제하지 못했어요.");
  }
  if (!count) {
    return jsonError(404, "not_found", "내 보드를 찾지 못했어요.");
  }

  return NextResponse.json({ ok: true, deleted: id });
}
