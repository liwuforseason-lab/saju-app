import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { PRODUCTS, reportPath } from "@/lib/products";
import { ZODIAC } from "@/lib/zodiac";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fixed = [
    { path: "/", priority: 1, freq: "daily" as const },
    { path: "/saju", priority: 0.95, freq: "weekly" as const },
    { path: "/zodiac", priority: 0.95, freq: "daily" as const },
    { path: "/today", priority: 0.9, freq: "daily" as const },
    { path: "/board", priority: 0.7, freq: "weekly" as const },
    { path: "/guide", priority: 0.6, freq: "monthly" as const },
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
