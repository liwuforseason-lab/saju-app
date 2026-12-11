import { ADSENSE_CLIENT } from "@/lib/env";

/**
 * 애드센스 ads.txt.
 *
 * - NEXT_PUBLIC_ADSENSE_CLIENT(ca-pub-…)가 설정되면 실제 인증 라인을 내보냅니다.
 * - 아직 게시자 ID가 없으면 **아무 내용도 없는 파일**을 200으로 내보냅니다.
 *   자리표시자(pub-xxxxxxxxxxxxxxxx)나 안내 주석을 남기지 않습니다. (체크리스트 #19)
 *   애드센스는 게시자 ID가 생긴 뒤 이 주소에서 자동으로 검증됩니다.
 */
export function GET() {
  const publisher = ADSENSE_CLIENT.replace(/^ca-/, "").trim();
  const body = /^pub-[0-9A-Za-z]{8,}$/.test(publisher)
    ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`
    : "";

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "X-Robots-Tag": "noindex",
    },
  });
}
