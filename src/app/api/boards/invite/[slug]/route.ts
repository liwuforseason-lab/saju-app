import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/boards/invite/[slug]
 * 초대 링크(share_slug)로 보드를 엽니다. 공개 보드는 로그인 없이 읽을 수 있습니다.
 * 응답에는 보드 화면에 필요한 값만 담습니다(주인 생년월일·계정 아이디는 보내지 않음).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!isSupabaseConfigured) {
    return jsonError(
      503,
      "supabase_not_configured",
      "궁합 보드 저장 기능은 Supabase 연결 후 사용할 수 있어요.",
    );
  }

  const { slug } = await params;
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return jsonError(503, "supabase_not_configured", "저장 기능을 준비 중이에요.");
  }

  const supabase = await getSupabaseServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  const { data: board, error } = await admin
    .from("compatibility_boards")
    .select("id, user_id, share_slug, title, owner_name, is_public")
    .eq("share_slug", slug)
    .maybeSingle();

  if (error) {
    return jsonError(500, "read_failed", "초대 링크를 확인하지 못했어요.");
  }

  const row = board as
    | {
        id: string;
        user_id: string;
        share_slug: string;
        title: string;
        owner_name: string;
        is_public: boolean;
      }
    | null;
  const isOwner = Boolean(user && row && user.id === row.user_id);

  if (!row || (!row.is_public && !isOwner)) {
    return jsonError(
      404,
      "not_found",
      "초대 링크가 만료됐거나 비공개 보드예요. 링크를 다시 확인해 주세요.",
    );
  }

  return NextResponse.json({
    board: {
      id: row.id,
      title: row.title,
      share_slug: row.share_slug,
      owner_name: row.owner_name,
    },
    isOwner,
  });
}
