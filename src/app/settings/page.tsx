import type { Metadata } from "next";
import Link from "next/link";
import BottomTabs from "@/components/kid/BottomTabs";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import NotificationSettings from "@/components/settings/NotificationSettings";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";

export const metadata: Metadata = {
  title: "알림·앱 설정",
  description: "오늘의 운세 알림과 홈 화면 앱 설치를 설정해요.",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

/** 알림·앱 설치 설정 (개인 설정 화면이라 검색에는 노출하지 않습니다) */
export default function SettingsPage() {
  return (
    <>
      <div className="ambient" aria-hidden="true">
        <span className="ambient__glow ambient__glow--a" />
        <span className="ambient__glow ambient__glow--b" />
      </div>

      <main className="app app--wide app--v3">
        <SiteHeader back title="알림·앱 설정" />

        <section className="page-hero">
          <p className="page-hero__kicker">하루 한 줄, 내 운세</p>
          <h1>
            알림과 <em>홈 화면 앱</em>
          </h1>
          <p>
            원하는 시간에 오늘의 운세를 받고, 달서당을 홈 화면에 앱처럼 추가해 두세요. 모두 무료이고
            추가 비용이 들지 않아요.
          </p>
        </section>

        <NotificationSettings />

        <InstallPrompt variant="panel" />

        <section className="card">
          <div className="card__head">
            <h3>보관과 삭제</h3>
          </div>
          <ul className="settings-list">
            <li>
              저장한 사주는 <b>30일</b> 보관 뒤 자동으로 지워져요. 로그인하지 않으면 이 브라우저에만
              남고, 로그인하면 계정에 저장돼요.
            </li>
            <li>
              알림 설정은 이 브라우저에만 저장되고, 언제든 끌 수 있어요.{" "}
              <Link href="/profiles" prefetch={false}>
                사주 프로필 관리 →
              </Link>
            </li>
            <li>
              저장한 정보를 바로 지우려면 <Link href="/profiles" prefetch={false}>저장 삭제</Link>{" "}
              또는 <Link href="/my" prefetch={false}>내 보관함</Link>에서 지울 수 있어요.
            </li>
          </ul>
          <p className="hint">
            <Link href="/privacy" prefetch={false}>
              개인정보처리방침 보기 →
            </Link>
          </p>
        </section>

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
