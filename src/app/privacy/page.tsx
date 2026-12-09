import type { Metadata } from "next";
import Link from "next/link";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { BRAND } from "@/lib/brand";
import { BUSINESS_INFO } from "@/lib/env";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description:
    "달서당이 수집하는 정보와 이용 목적, 보관 기간, 쿠키·광고(구글 애드센스) 관련 안내를 정리했습니다.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <main className="app app--wide">
        <SiteHeader back title="개인정보처리방침" />

        <article className="legal">
          <h1>개인정보처리방침</h1>
          <p className="legal__meta">시행일: 2026년 12월 9일</p>

          <p>
            {BUSINESS_INFO.name}(이하 “운영자”)은 “{BRAND.name}”(이하 “서비스”)을 운영하며
            이용자의 개인정보를 소중히 다룹니다. 본 방침은 어떤 정보를 어떤 목적으로
            처리하고, 얼마나 보관하며, 이용자가 어떤 권리를 갖는지 안내합니다.
          </p>

          <h2>1. 수집하는 정보와 이용 목적</h2>
          <table className="legal__table">
            <thead>
              <tr>
                <th>구분</th>
                <th>항목</th>
                <th>목적</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>사주 풀이(비회원)</td>
                <td>생년월일, 태어난 시간, 성별, 이름(선택)</td>
                <td>만세력 계산과 풀이 생성. 서버에 저장하지 않고 브라우저에서 계산합니다.</td>
              </tr>
              <tr>
                <td>로그인·저장(선택)</td>
                <td>카카오 계정 식별자, 닉네임, 저장한 사주·궁합 보드</td>
                <td>내 사주 다시 보기, 궁합 보드 공유</td>
              </tr>
              <tr>
                <td>자동 수집</td>
                <td>접속 기기·브라우저 정보, 접속 기록, 쿠키</td>
                <td>서비스 안정 운영, 통계, 광고 게재</td>
              </tr>
            </tbody>
          </table>
          <p>
            이름·성별·태어난 시간은 모두 선택 입력이며, 입력하지 않아도 풀이를 볼 수
            있습니다. 생년월일은 풀이를 만드는 데만 사용하고, 저장 기능을 사용하지
            않으면 서버에 남기지 않습니다.
          </p>

          <h2>2. 보관 기간</h2>
          <p>
            회원이 저장한 사주·궁합 보드는 회원이 삭제하거나 로그인 연결을 해지할 때까지
            보관합니다. 접속 기록은 관련 법령에 따라 최대 3개월 보관할 수 있으며, 목적이
            달성된 정보는 지체 없이 파기합니다. 전자적 파일은 복구할 수 없는 방법으로
            삭제합니다.
          </p>

          <h2>3. 쿠키와 광고</h2>
          <p>
            서비스는 로그인 유지, 화면 설정 기억, 광고 게재를 위해 쿠키를 사용합니다.
            이용자는 브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있으며, 이 경우
            로그인 유지 등 일부 기능이 제한될 수 있습니다.
          </p>
          <p>
            서비스는 구글 애드센스를 통해 광고를 게재합니다. 구글을 포함한 제3자 광고
            사업자는 쿠키를 사용하여 이용자의 이전 방문 기록을 기반으로 광고를 표시할
            수 있습니다. 구글의 광고 쿠키 사용에 대한 자세한 내용과 거부 방법은{" "}
            <a
              href="https://policies.google.com/technologies/ads?hl=ko"
              target="_blank"
              rel="noopener noreferrer"
            >
              구글 광고 정책 안내
            </a>
            에서 확인할 수 있고,{" "}
            <a
              href="https://www.google.com/settings/ads"
              target="_blank"
              rel="noopener noreferrer"
            >
              구글 광고 설정
            </a>
            에서 맞춤 광고를 끌 수 있습니다.
          </p>

          <h2>4. 제3자 제공 및 처리 위탁</h2>
          <p>
            운영자는 이용자의 개인정보를 판매하거나 마케팅 목적으로 제3자에게 제공하지
            않습니다. 다만 서비스 운영을 위해 아래 사업자의 서비스를 이용하며, 필요한
            범위에서만 정보가 처리됩니다.
          </p>
          <ul className="prose-list">
            <li>Supabase — 로그인한 회원의 저장 데이터 보관(해외 리전 포함)</li>
            <li>Vercel — 웹사이트 호스팅과 접속 기록 처리</li>
            <li>카카오 — 회원이 로그인을 선택한 경우 본인 식별</li>
            <li>Google AdSense — 광고 게재와 쿠키 기반 측정</li>
            <li>쿠팡 파트너스 — 제휴 링크 클릭·구매 실적 측정</li>
          </ul>

          <h2>5. 이용자의 권리</h2>
          <p>
            이용자는 언제든지 자신의 정보를 조회·수정·삭제하거나 처리 정지를 요청할 수
            있습니다. 로그인한 경우 보관함에서 저장한 사주와 궁합 보드를 직접 삭제할 수
            있고, 그 밖의 요청은 아래 문의처로 알려 주시면 지체 없이 처리합니다.
          </p>

          <h2>6. 아동의 개인정보</h2>
          <p>
            서비스는 만 14세 미만 아동을 대상으로 하지 않으며, 만 14세 미만 아동의
            개인정보를 의도적으로 수집하지 않습니다. 보호자가 이를 알게 된 경우 문의처로
            알려 주시면 즉시 삭제합니다.
          </p>

          <h2>7. 안전성 확보 조치</h2>
          <p>
            운영자는 개인정보 보호를 위해 전송 구간 암호화(HTTPS), 접근 권한 최소화,
            인증 키 관리 등의 조치를 취하고 있습니다. 다만 인터넷을 통한 전송은 완전한
            안전을 보장할 수 없으므로, 민감한 정보는 입력하지 않으시길 권합니다.
          </p>

          <h2>8. 방침의 변경</h2>
          <p>
            본 방침이 변경되는 경우 서비스 화면을 통해 공지합니다. 중요한 변경이 있는
            경우 시행일 이전에 안내합니다.
          </p>

          <h2>9. 문의처</h2>
          <p>
            개인정보 관련 문의: {BUSINESS_INFO.contact}
            <br />
            상호 {BUSINESS_INFO.name} · 대표 {BUSINESS_INFO.owner} · 사업자등록번호{" "}
            {BUSINESS_INFO.number}
            <br />
            주소: {BUSINESS_INFO.address}
          </p>
          <p>
            <Link href="/terms">이용약관 보기</Link>
          </p>
        </article>

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
