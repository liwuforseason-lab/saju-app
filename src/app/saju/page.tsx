import type { Metadata } from "next";
import SajuApp from "@/components/saju/SajuApp";

/**
 * 사주 풀이는 개인 결과 화면입니다. 지시서 v2 3-3에 따라 검색 색인에서 제외합니다.
 * (robots.ts에서도 /saju를 막고, next.config.ts에서 X-Robots-Tag를 함께 보냅니다.)
 */
export const metadata: Metadata = {
  title: "무료 만세력 사주 — 사주팔자·오행·올해 운세",
  description:
    "태어난 순간의 여덟 글자를 만세력으로 풀어 오행 균형, 일간 성향, 올해 운세와 오늘의 운세까지 무료로 확인하세요. 심화 해설도 모두 무료로 열려 있어요.",
  robots: { index: false, follow: false, nocache: true },
};

export default function SajuPage() {
  return <SajuApp />;
}
