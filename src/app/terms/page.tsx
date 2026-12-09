import type { Metadata } from "next";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { BRAND } from "@/lib/brand";
import { BUSINESS_INFO } from "@/lib/env";

export const metadata: Metadata = {
  title: "이용약관",
  description:
    "달서당의 서비스 이용약관. 무료 운세 콘텐츠의 이용 조건, 광고·제휴 링크, 책임의 한계를 안내합니다.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <main className="app app--wide">
        <SiteHeader back title="이용약관" />

        <article className="legal">
          <h1>서비스 이용약관</h1>
          <p className="legal__meta">시행일: 2026년 12월 9일</p>

          <h2>제1조 (목적)</h2>
          <p>
            본 약관은 {BUSINESS_INFO.name}(이하 “운영자”)이 운영하는 “{BRAND.name}”(이하
            “서비스”)의 이용과 관련하여 운영자와 이용자 사이의 권리·의무와 책임 사항을
            정하는 것을 목적으로 합니다.
          </p>

          <h2>제2조 (서비스의 내용)</h2>
          <p>
            서비스는 절기와 윤달을 반영한 만세력을 기반으로 사주 풀이, 오늘의 운세,
            띠별 운세, 궁합, 신년운세, 대운, 월별 운세 등의 콘텐츠를 제공합니다. 모든
            풀이는 회원가입이나 결제 없이 무료로 이용할 수 있습니다.
          </p>
          <p>
            일부 기능(사주 저장, 궁합 보드 공유)은 카카오 로그인이 필요할 수 있으며,
            로그인하지 않아도 기본 풀이는 모두 이용할 수 있습니다.
          </p>

          <h2>제3조 (운세 콘텐츠의 성격)</h2>
          <p>
            운세 콘텐츠는 재미와 자기 이해를 위한 참고 자료입니다. 의료·법률·투자·진로
            등 전문적 판단을 대신하지 않으며, 이를 근거로 한 결정과 결과에 대해 운영자는
            책임을 지지 않습니다. 중요한 결정은 전문가의 도움과 본인의 판단으로 해 주세요.
          </p>

          <h2>제4조 (광고 및 제휴)</h2>
          <p>
            서비스는 수익을 위해 구글 애드센스 등 제3자 광고를 게재하고, 쿠팡 파트너스
            등 제휴 마케팅 링크를 포함합니다. 제휴 링크를 통해 구매가 이루어질 경우
            운영자가 일정액의 수수료를 받을 수 있으며, 이용자가 지불하는 금액에는
            영향을 주지 않습니다.
          </p>
          <p>
            광고와 제휴 링크를 통한 외부 사이트의 상품·서비스는 해당 판매자의 책임이며,
            운영자는 그 내용을 보증하지 않습니다.
          </p>

          <h2>제5조 (이용자의 의무)</h2>
          <p>
            이용자는 서비스를 본래의 목적에 맞게 이용해야 하며, 자동화된 수단으로
            과도한 요청을 보내거나 서비스의 정상 운영을 방해해서는 안 됩니다. 타인의
            정보를 도용하여 사주를 조회하거나, 결과를 타인에게 피해가 되도록 사용해서도
            안 됩니다.
          </p>

          <h2>제6조 (지식재산권)</h2>
          <p>
            서비스가 제공하는 화면, 문장, 이미지, 계산 엔진의 구성은 운영자의 지식재산입니다.
            개인적인 감상과 공유를 위한 인용은 환영하지만, 무단 복제·배포·판매·재가공하여
            별도의 서비스를 만드는 행위는 금지합니다.
          </p>

          <h2>제7조 (서비스의 변경·중단)</h2>
          <p>
            운영자는 서비스의 내용을 개선하거나 변경할 수 있으며, 시스템 점검·장애·운영
            사정에 따라 일부 또는 전부를 일시 중단할 수 있습니다. 무료로 제공되는
            서비스이므로 별도의 보상이나 사전 통지를 보장하지 않습니다.
          </p>

          <h2>제8조 (책임의 한계)</h2>
          <p>
            운영자는 천재지변, 통신 장애, 이용자의 기기·환경 문제 등 운영자의 합리적인
            통제를 벗어난 사유로 발생한 손해에 대해 책임을 지지 않습니다. 서비스 이용과
            관련한 분쟁은 대한민국 법률을 적용합니다.
          </p>

          <h2>제9조 (문의)</h2>
          <p>
            서비스 이용 문의: {BUSINESS_INFO.contact}
            <br />
            상호 {BUSINESS_INFO.name} · 대표 {BUSINESS_INFO.owner} · 사업자등록번호{" "}
            {BUSINESS_INFO.number}
            <br />
            주소: {BUSINESS_INFO.address}
          </p>

          <h2>부칙</h2>
          <p>본 약관은 2026년 12월 9일부터 시행합니다.</p>
        </article>

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
