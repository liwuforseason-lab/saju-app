import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import BottomTabs from "@/components/kid/BottomTabs";
import ProductGrid from "@/components/kid/ProductGrid";
import SiteFooter from "@/components/SiteFooter";
import AuthChip from "@/components/auth/AuthChip";
import HomePersonalFortune from "@/components/home/HomePersonalFortune";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import BrandMark from "@/components/site/BrandMark";
import DesktopNav from "@/components/site/DesktopNav";
import { BRAND } from "@/lib/brand";
import { COUPANG_DISCLOSURE, COUPANG_REL, coupangItemUrl, coupangLinkLabel } from "@/lib/coupang";import { Saju } from "@/lib/saju";
import type { Element } from "@/lib/saju/types";
import { seoulToday, todaysZodiac } from "@/lib/zodiac";

const ENTRY = [
  {
    href: "/saju?start=form",
    kicker: "만세력 사주",
    title: "내 사주 전체 보기",
    desc: "사주팔자·오행·올해 흐름까지 여덟 장",
    emoji: "📜",
  },
  {
    href: "/zodiac",
    kicker: "12띠",
    title: "오늘의 띠별 운세",
    desc: "내 띠로 바로 확인하는 오늘의 기운",
    emoji: "🐰",
  },
  {
    href: "/today",
    kicker: "일진",
    title: "오늘의 운세",
    desc: "생년월일로 보는 하루의 흐름",
    emoji: "🔮",
  },
];

const ITEM_ELEMENTS: Element[] = ["목", "화", "수"];

export default function HomeLanding() {
  const today = seoulToday();
  const ranking = todaysZodiac(today);
  const top = ranking.slice(0, 3);

  return (
    <div className="home">
      {/* ───────────────────────── 첫 화면 ───────────────────────── */}
      <section className="hero-night" aria-label="달서당 시작 화면">
        <picture className="hero-night__bg">
          <source srcSet="/assets/dalbit/hero-night.webp" type="image/webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/dalbit/hero-night.jpg"
            alt="초승달에 앉아 등불을 든 옥토끼와 밤하늘 산"
            fetchPriority="high"
          />
        </picture>
        <span className="hero-night__veil" aria-hidden="true" />

        <header className="hero-night__bar">
          <Link className="hero-night__brand" href="/" prefetch={false}>
            <BrandMark className="hero-night__mark" />
            <span>
              <b>{BRAND.name}</b>
              <small>{BRAND.tagline}</small>
            </span>
          </Link>
          <AuthChip />
        </header>
        <DesktopNav className="hero-night__nav" />

        <div className="hero-night__copy">
          <p className="hero-night__eyebrow">四柱八字 · 만세력</p>
          <h1 className="hero-night__title">
            내 사주팔자,
            <br />
            <span>달빛 아래 펼치다</span>
          </h1>
          <p className="hero-night__sub">
            태어난 순간의 여덟 글자로
            <br />
            타고난 성향과 오늘의 기운을 읽어 드려요.
          </p>
        </div>

        <div className="hero-night__cta">
          <Link className="brush-btn" href="/saju?start=form" prefetch={false}>
            내 사주팔자 바로 확인하기
          </Link>
          <p className="hero-night__note">무료 · 30초 · 로그인 없이 · 바로 입력</p>
        </div>

        <a className="hero-night__scroll" href="#start">
          <span>오늘의 띠운 보기</span>
          <span aria-hidden="true">↓</span>
        </a>
      </section>

      {/* ───────────────────────── 본문 ───────────────────────── */}
      <main className="home-main" id="start">
        <HomePersonalFortune />

        <section className="home-entries" aria-label="바로가기">
          {ENTRY.map((entry) => (
            <Link className="entry" href={entry.href} key={entry.href} prefetch={false}>
              <span className="entry__emoji" aria-hidden="true">
                {entry.emoji}
              </span>
              <span className="entry__body">
                <small>{entry.kicker}</small>
                <b>{entry.title}</b>
                <span>{entry.desc}</span>
              </span>
              <span className="entry__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </section>

        <InstallPrompt />

        <AdSlot variant="top" />

        <section className="home-zodiac" aria-label="오늘의 띠별 운세">
          <div className="sec-head">
            <p className="sec-head__kicker">
              {today.label} {today.weekday} · 일진 {ranking[0]?.day.ganja}
            </p>
            <h2>오늘 기운이 좋은 띠</h2>
          </div>

          <ol className="rank">
            {top.map((fortune, index) => (
              <li key={fortune.animal.key}>
                <Link href={`/zodiac/${fortune.animal.key}`} prefetch={false}>
                  <span className={`rank__num rank__num--${index + 1}`}>{index + 1}</span>
                  <span className="rank__emoji" aria-hidden="true">
                    {fortune.animal.emoji}
                  </span>
                  <span className="rank__body">
                    <b>{fortune.animal.fullName}</b>
                    <small>{fortune.headline}</small>
                  </span>
                  <span className="rank__score">
                    {fortune.score}
                    <small>점</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>

          <div className="zodiac-grid">
            {ranking.map((fortune) => (
              <Link
                key={fortune.animal.key}
                className="zodiac-chip"
                href={`/zodiac/${fortune.animal.key}`}
                prefetch={false}
              >
                <span aria-hidden="true">{fortune.animal.emoji}</span>
                <b>{fortune.animal.name}</b>
                <small>{fortune.score}</small>
              </Link>
            ))}
          </div>

          <Link className="sec-more" href="/zodiac" prefetch={false}>
            12띠 전체 운세 보기 <span aria-hidden="true">→</span>
          </Link>
        </section>

        <ProductGrid />

        <AdSlot variant="middle" />

        <section className="home-items" aria-label="개운템 추천">
          <div className="sec-head">
            <p className="sec-head__kicker">오행의 색과 소재</p>
            <h2>부족한 기운을 채우는 참고 목록</h2>
            <p className="sec-head__desc">
              사주에서 약한 오행의 색·소재를 일상에 더해 보는 참고 목록이에요. 내 사주를
              보면 어떤 기운이 부족한지 알려 드리고, 점수와는 무관합니다.
            </p>
          </div>

          <p className="affiliate-note">
            <b>제휴 안내</b> — {COUPANG_DISCLOSURE}
          </p>

          <div className="items-grid">
            {ITEM_ELEMENTS.map((elem) => {
              const item = (Saju.LUCKY_ITEMS[elem] ?? [])[0];
              if (!item) return null;
              const url = coupangItemUrl(elem, 0, item.query, Saju.COUPANG_LINK_MAP);
              return (
                <a
                  className="item-card"
                  key={`${elem}-${item.name}`}
                  href={url}
                  target="_blank"
                  rel={COUPANG_REL}
                >
                  <span className="item-card__emoji" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="item-card__body">
                    <small>
                      {elem}({Saju.ELEM_INFO[elem].hanja}) 기운
                    </small>
                    <b>{item.name}</b>
                    <span>{item.desc}</span>
                    <span className="item-card__cta">{coupangLinkLabel(url)} →</span>
                  </span>
                </a>
              );
            })}
          </div>

          <p className="disclosure">
            상품을 보든 보지 않든 사주 점수와 해설은 달라지지 않습니다. 링크는 쿠팡 검색
            결과로 이동합니다.
          </p>
        </section>

        <section className="home-about" aria-label="사주 안내">
          <div className="sec-head">
            <p className="sec-head__kicker">처음이라면</p>
            <h2>사주, 어디서부터 보면 될까요?</h2>
          </div>
          <p className="home-about__text">
            사주팔자는 태어난 해·달·일·시를 여덟 글자(간지)로 적은 것이에요. 같은
            날 태어나도 시에 따라 기운이 달라지고, 그 여덟 글자의 균형을 보면 성격과
            재물·일·관계의 결을 읽을 수 있어요. 달서당은 절기와 윤달을 반영한
            만세력으로 계산하고, 어려운 한자 대신 일상의 말로 풀어 드립니다.
          </p>
          <Link className="sec-more" href="/guide" prefetch={false}>
            사주·만세력 쉬운 안내 읽기 <span aria-hidden="true">→</span>
          </Link>
        </section>

        <SiteFooter />
      </main>

      <BottomTabs />
    </div>
  );
}
