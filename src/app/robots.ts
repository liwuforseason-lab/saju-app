import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

/**
 * robots.txt — 3단계 SEO 정리.
 *
 * 색인 대상: 홈, 띠별 목록·상세, 오늘의 운세, 사주 안내, 무료 리포트(/report/*), 약관·처리방침.
 * 색인 제외: 개인 결과·보관함·궁합 보드·로그인·인증/API 경로.
 *  - 지시서 v2 3-3에 따라 /saju(개인 결과), /my(보관함), /board(궁합 보드),
 *    /login, /api/*, /auth/*는 robots.txt에서 막고, 각 페이지에서도
 *    robots 메타(noindex, nofollow)와 X-Robots-Tag 헤더로 함께 표시합니다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/auth/", "/my", "/login", "/board", "/saju", "/profiles", "/settings"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
