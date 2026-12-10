import Link from "next/link";
import AuthChip from "@/components/auth/AuthChip";
import DesktopNav from "@/components/site/DesktopNav";
import { BRAND } from "@/lib/brand";
import BrandMark from "@/components/site/BrandMark";

interface Props {
  /** 뒤로가기 링크를 보여 줄지 */
  back?: boolean;
  /** 뒤로가기 목적지 */
  backHref?: string;
  /** 상단에 얹을 제목 (없으면 브랜드명) */
  title?: string;
}

/** 안쪽 화면 공용 상단 바 */
export default function SiteHeader({ back = false, backHref = "/", title }: Props) {
  return (
    <header className="site-head">
      {back ? (
        <Link className="site-head__back" href={backHref} prefetch={false} aria-label="뒤로">
          ←
        </Link>
      ) : null}
      <Link className="site-head__brand" href="/" prefetch={false}>
        <BrandMark className="site-head__mark" />
        <span>
          <b>{BRAND.name}</b>
          {title ? <small>{title}</small> : null}
        </span>
      </Link>
      <DesktopNav className="site-head__nav" />
      <div className="site-head__right">
        <AuthChip />
      </div>
    </header>
  );
}
