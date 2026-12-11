import type { Metadata } from "next";
import HomeLanding from "@/components/home/HomeLanding";
import { BRAND } from "@/lib/brand";

/**
 * 홈에 오늘의 띠별 운세가 들어가므로, 캐시가 전날 데이터를 붙잡지 않도록
 * 요청마다 한국 시간 기준 '오늘'로 그립니다.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${BRAND.name} — 무료 사주·띠별 운세·오늘의 운세`,
  description: BRAND.description,
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    title: `${BRAND.name} — ${BRAND.oneLine}`,
    description: BRAND.description,
  },
};

export default function HomePage() {
  return <HomeLanding />;
}
