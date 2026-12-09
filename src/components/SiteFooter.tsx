import Link from "next/link";
import { BRAND, NAV } from "@/lib/brand";
import { BUSINESS_INFO } from "@/lib/env";
import BrandMark from "@/components/site/BrandMark";

/** 모든 화면 아래에 붙는 공용 푸터 (광고·제휴 고지 + 운영자 정보) */
export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="site-foot__brand">
        <BrandMark className="site-foot__mark" />
        <div>
          <b>{BRAND.name}</b>
          <p>{BRAND.tagline}</p>
        </div>
      </div>

      <nav className="site-foot__links" aria-label="바닥 메뉴">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} prefetch={false}>
            {item.label}
          </Link>
        ))}
        <Link href="/terms">이용약관</Link>
        <Link href="/privacy">개인정보처리방침</Link>
      </nav>

      <p className="site-foot__note">
        이 사이트는 쿠팡 파트너스 활동의 일환으로 일정액의 수수료를 제공받습니다.
        <br />
        일부 페이지에는 구글 애드센스 광고가 게재됩니다.
      </p>

      <div className="site-foot__biz">
        <p>
          상호 {BUSINESS_INFO.name} · 대표 {BUSINESS_INFO.owner}
        </p>
        <p>사업자등록번호 {BUSINESS_INFO.number}</p>
        <p>{BUSINESS_INFO.address}</p>
        <p>문의 {BUSINESS_INFO.contact}</p>
      </div>

      <p className="site-foot__note">
        운세 콘텐츠는 재미와 참고를 위한 것이며, 의료·법률·투자 판단의 근거가 되지
        않습니다. 중요한 결정은 스스로의 판단으로 해 주세요.
      </p>

      <p className="site-foot__copy">
        © {new Date().getFullYear()} {BRAND.name}
      </p>
    </footer>
  );
}
