import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { PRODUCTS, reportPath } from "@/lib/products";
import { ZODIAC } from "@/lib/zodiac";

/**
 * sitemap.xml — 검색에 공개하는 주소만 담습니다.
 * 색인 제외 주소(/saju, /my, /board, /login)는 넣지 않습니다.
 * (사이트맵의 모든 주소는 200으로 응답해야 하고, noindex 주소를 넣으면 신호가 엇갈립니다.)
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fixed = [
    { path: "/", priority: 1, freq: "daily" as const },
    { path: "/zodiac", priority: 0.95, freq: "daily" as const },
    { path: "/today", priority: 0.9, freq: "daily" as const },
    { path: "/guide", priority: 0.8, freq: "monthly" as const },
    { path: "/terms", priority: 0.2, freq: "yearly" as const },
    { path: "/privacy", priority: 0.2, freq: "yearly" as const },
  ];

  return [
    ...fixed.map((item) => ({
      url: `${SITE_URL}${item.path}`,
      lastModified: now,
      changeFrequency: item.freq,
      priority: item.priority,
    })),
    ...PRODUCTS.filter((product) => product.type !== "saju").map((product) => ({
      url: `${SITE_URL}${reportPath(product.type)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...ZODIAC.map((animal) => ({
      url: `${SITE_URL}/zodiac/${animal.key}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
