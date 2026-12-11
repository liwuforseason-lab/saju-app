import type { Metadata } from "next";
import TodayScreen from "@/components/today/TodayScreen";

export const metadata: Metadata = {
  title: "오늘의 운세 — 생년월일로 보는 무료 오늘운세",
  description:
    "생년월일을 넣으면 오늘의 일진과의 관계로 하루의 흐름과 재물·애정·일·건강운, 행운의 색·숫자까지 무료로 알려 드려요. 로그인 없이 바로 볼 수 있습니다.",
  alternates: { canonical: "/today" },
  openGraph: {
    url: "/today",
    title: "오늘의 운세 — 생년월일로 보는 무료 오늘운세",
    description: "오늘의 일진과 내 사주로 보는 하루의 흐름. 무료로 확인하세요.",
  },
};

export default function TodayPage() {
  return <TodayScreen />;
}
