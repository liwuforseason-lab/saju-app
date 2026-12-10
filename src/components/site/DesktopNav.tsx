"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/saju", label: "사주" },
  { href: "/zodiac", label: "띠별 운세" },
  { href: "/today", label: "오늘운세" },
  { href: "/board", label: "궁합" },
];

/** 데스크톱(넓은 화면) 상단 메뉴. 모바일에서는 하단 탭이 그 역할을 합니다. */
export default function DesktopNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={`desk-nav${className ? ` ${className}` : ""}`} aria-label="주요 메뉴">
      {ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            className={`desk-nav__item${active ? " is-active" : ""}`}
            href={item.href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
