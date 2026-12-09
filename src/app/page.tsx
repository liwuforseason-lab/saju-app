import HomeLanding from "@/components/home/HomeLanding";

/** 띠별 오늘 운세가 30분마다 새로 반영되도록 정적 재생성 */
export const revalidate = 1800;

export default function HomePage() {
  return <HomeLanding />;
}
