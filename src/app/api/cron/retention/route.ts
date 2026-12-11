import { NextResponse } from "next/server";
import { purgeExpiredUsers } from "@/lib/retention";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 매일 1회 도는 30일 만료 정리 (Vercel Cron → vercel.json).
 *
 * - CRON_SECRET 이 설정돼 있으면 `Authorization: Bearer <CRON_SECRET>` 를 요구합니다.
 * - 설정이 없으면 Vercel Cron 이 보내는 표식(x-vercel-cron 헤더 / vercel-cron UA)만 받습니다.
 * 이 작업은 '이미 30일이 지난' 계정의 데이터만 지우므로, 설령 외부에서 호출해도
 * 보관 정책보다 이른 삭제는 일어나지 않습니다.
 */
function authorized(request: Request): boolean {
  const secret = (process.env.CRON_SECRET ?? "").trim();
  const header = request.headers.get("authorization") ?? "";
  const ua = request.headers.get("user-agent") ?? "";
  // Vercel Cron 은 user-agent(vercel-cron/1.0)와 x-vercel-cron-schedule 헤더를 함께 보냅니다.
  const fromVercelCron =
    ua.toLowerCase().includes("vercel-cron") &&
    request.headers.get("x-vercel-cron-schedule") !== null;

  if (secret) return header === `Bearer ${secret}` || fromVercelCron;
  // 비밀값이 없는 배포에서는 Vercel Cron 표식만 허용합니다.
  return fromVercelCron;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json(
      { error: "unauthorized", message: "만료 정리는 예약 실행만 호출할 수 있어요." },
      { status: 401 },
    );
  }

  try {
    const result = await purgeExpiredUsers();
    return NextResponse.json({
      ok: true,
      at: new Date().toISOString(),
      retentionDays: 30,
      ...result,
    });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "만료 정리를 실행하지 못했어요.";
    return NextResponse.json({ ok: false, error: "cron_failed", message }, { status: 500 });
  }
}
