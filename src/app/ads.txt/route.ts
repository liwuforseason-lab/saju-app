import { ADSENSE_CLIENT } from "@/lib/env";

/**
 * 애드센스 ads.txt.
 * NEXT_PUBLIC_ADSENSE_CLIENT(ca-pub-…)가 설정되면 실제 인증 라인을,
 * 아직 없으면 안내 주석을 내보냅니다.
 */
export function GET() {
  const publisher = ADSENSE_CLIENT.replace(/^ca-/, "");
  const body = publisher
    ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`
    : `# 애드센스 게시자 ID(NEXT_PUBLIC_ADSENSE_CLIENT)를 설정하면 ads.txt 가 자동으로 채워집니다.\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
