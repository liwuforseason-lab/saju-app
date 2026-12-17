import type { Metadata } from "next";
import Link from "next/link";
import BottomTabs from "@/components/kid/BottomTabs";
import ProfileManager from "@/components/profiles/ProfileManager";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: "내 사주 프로필",
  description: "내 사주와 가족·연인·친구 사주를 저장해 두고 한 번에 불러와요.",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

/**
 * 사주 프로필 관리자.
 * 비로그인은 이 브라우저(30일), 로그인은 계정 DB(30일)에 저장합니다.
 */
export default function ProfilesPage() {
  return (
    <>
      <div className="ambient" aria-hidden="true">
        <span className="ambient__glow ambient__glow--a" />
        <span className="ambient__glow ambient__glow--b" />
      </div>

      <main className="app app--wide app--v3">
        <SiteHeader back title="내 사주 프로필" />

        <section className="page-hero">
          <p className="page-hero__kicker">여러 사람의 사주를 한 곳에</p>
          <h1>
            내 사주, <em>가족·연인·친구 사주</em>까지
          </h1>
          <p>
            한 번 저장해 두면 사주 풀이·오늘의 운세·궁합에서 누르기만 하면 바로 불러와요. 저장한
            사주는 30일 뒤 자동으로 지워지고, 언제든 <b>저장 삭제</b>로 바로 지울 수 있어요.
          </p>
        </section>

        <ToastProvider>
          <ProfileManager />
        </ToastProvider>

        <section className="card profiles__guide">
          <div className="card__head">
            <h3>이렇게 써요</h3>
          </div>
          <ol className="profiles__steps">
            <li>
              <b>저장</b> — 이름·관계·태어난 날(시간은 몰라도 돼요)을 넣고 저장해요.
            </li>
            <li>
              <b>한 번에 불러오기</b> — 사주·오늘 운세 화면 위의 칩을 누르면 그 사람 사주로 바로
              계산해요.
            </li>
            <li>
              <b>홈에서 매일</b> — 본인 사주를 저장하면 홈 화면에 오늘의 운세가 뜨고, 원하면 정한
              시간에 알림을 받아요.
            </li>
          </ol>
          <p className="hint">
            궁합 화면에서도 저장한 프로필을 눌러 내 사주를 바로 채울 수 있어요.{" "}
            <Link href="/board" prefetch={false}>
              궁합 보드 열기 →
            </Link>
          </p>
        </section>

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
