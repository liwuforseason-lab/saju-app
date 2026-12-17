import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 카카오 로그인 콜백 등에서 오는 쿼리스트링을 그대로 쓰기 위해 별도 rewrite 는 두지 않습니다.
  async headers() {
    // 개인 결과·보관함·궁합·로그인·인증 API는 검색 색인에서 제외합니다.
    // (페이지 robots 메타 + robots.txt와 함께 세 겹으로 막습니다.)
    const noIndexSources = [
      "/api/:path*",
      "/auth/:path*",
      "/my",
      "/my/:path*",
      "/login",
      "/board",
      "/saju",
      "/profiles",
      "/settings",
    ];

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      // 서비스 워커·매니페스트는 항상 새 버전을 확인하게 합니다(캐시 고정 금지).
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Content-Type", value: "application/manifest+json; charset=utf-8" },
        ],
      },
      ...noIndexSources.map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
};

export default nextConfig;
