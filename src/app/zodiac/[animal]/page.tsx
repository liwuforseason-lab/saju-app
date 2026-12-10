import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/ads/AdSlot";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import {
  ZODIAC,
  josaEun,
  seoulToday,
  zodiacFortune,
  zodiacOf,
  type ZodiacPart,
} from "@/lib/zodiac";
/**
 * 상세도 같은 이유로 매 요청 한국 시간 '오늘'로 그림니다.
 * (목록·상세·홈이 같은 날짜와 점수를 보여 주도록 통일)
 */
export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ animal: string }>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { animal: key } = await params;
  const animal = zodiacOf(key);
  if (!animal) return { title: "띠별 운세" };
  const years = animal.birthYears.slice(0, 4).join("·");
  return {
    title: `${animal.fullName} 오늘의 운세 — 재물·애정·일·건강운`,
    description: `${animal.fullName}(${animal.hanja}, ${years}년생)의 오늘 운세. 일진과의 관계로 보는 재물운·애정운·일운·건강운과 행운의 색·숫자까지 무료로 확인하세요.`,
    alternates: { canonical: `/zodiac/${animal.key}` },
  };
}

function ScoreRow({ label, part }: { label: string; part: ZodiacPart }) {
  return (
    <div className="score-row">
      <div className="score-row__head">
        <b>{label}</b>
        <span>{part.score}점</span>
      </div>
      <span className="score-row__bar" aria-hidden="true">
        <i style={{ width: `${part.score}%` }} />
      </span>
      <p>{part.text}</p>
    </div>
  );
}

export default async function ZodiacDetailPage({ params }: Params) {
  const { animal: key } = await params;
  const animal = zodiacOf(key);
  if (!animal) notFound();

  const today = seoulToday();
  const fortune = zodiacFortune(animal, today);
  const others = ZODIAC.filter((item) => item.key !== animal.key).slice(0, 6);

  return (
    <>
      <main className="app app--wide">
        <SiteHeader back backHref="/zodiac" title={`${animal.fullName} 운세`} />

        <section className={`zodiac-hero tone-bg-${fortune.tone}`}>
          <p className="zodiac-hero__kicker">
            {today.label} {today.weekday}
          </p>
          <div className="zodiac-hero__top">
            <span className="zodiac-hero__emoji" aria-hidden="true">
              {animal.emoji}
            </span>
            <div>
              <h1>
                {animal.fullName}
                <span>{animal.hanja}</span>
              </h1>
              <p className="zodiac-hero__tone">{fortune.bandLabel}</p>
            </div>
            <div className="zodiac-hero__score">
              <b>{fortune.score}</b>
              <small>점</small>
            </div>
          </div>
          <p className="zodiac-hero__headline">{fortune.headline}</p>
          <p className="zodiac-hero__summary">{fortune.summary}</p>
        </section>

        <section className="card">
          <div className="card__head">
            <h2>오늘의 4가지 운</h2>
            <span className="card__sub">일진 {fortune.day.ganja}</span>
          </div>
          <ScoreRow label="💰 재물운" part={fortune.money} />
          <ScoreRow label="💗 애정운" part={fortune.love} />
          <ScoreRow label="💼 일·학업운" part={fortune.work} />
          <ScoreRow label="🌿 건강운" part={fortune.health} />
        </section>

        <AdSlot variant="top" />

        <section className="card lucky-card">
          <div className="card__head">
            <h2>오늘의 행운</h2>
            <span className="card__sub">곁에 두면 좋아요</span>
          </div>
          <div className="lucky-grid">
            <div>
              <i style={{ background: fortune.lucky.color.hex }} aria-hidden="true" />
              <b>{fortune.lucky.color.name}</b>
              <small>행운의 색</small>
            </div>
            <div>
              <b>{fortune.lucky.number}</b>
              <small>행운의 숫자</small>
            </div>
            <div>
              <b>{fortune.lucky.hour}</b>
              <small>좋은 시간</small>
            </div>
            <div>
              <b>{fortune.lucky.place}</b>
              <small>좋은 장소</small>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card__head">
            <h2>오늘 이렇게 해 보세요</h2>
            <span className="card__sub">{animal.fullName} 맞춤</span>
          </div>
          <ul className="do-list">
            <li>
              <span aria-hidden="true">🌱</span> {fortune.doThis}
            </li>
            <li>
              <span aria-hidden="true">🍂</span> {fortune.avoidThis}
              {josaEun(fortune.avoidThis)} 피하세요
            </li>
          </ul>
          <div className="zodiac-pair">
            <p>
              <b>잘 맞는 띠</b> {animal.friends.join(" · ")}
            </p>
            <p>
              <b>부딪히기 쉬운 띠</b> {animal.rival}
            </p>
          </div>
        </section>

        <section className="prose-card">
          <h2>{animal.fullName}, 어떤 사람인가요?</h2>
          <p>{animal.traits}</p>
          <p>
            강점은 {animal.strengths.join(", ")}이에요. 다만 {animal.caution} 이 점만
            조심하면 사람과 일이 한결 수월해집니다.
          </p>
          <p>
            {animal.fullName}는{" "}
            {animal.birthYears.slice(0, 6).join("년·")}년생이에요. 사주에서는 한 해가 입춘(2월
            4일경)에 바뀌므로, 1~2월 초에 태어났다면 앞 해의 띠로 볼 수 있어요. 같은 띠라도
            태어난 달·날·시에 따라 사주는 달라지니, 정확한 풀이는 생년월일을 넣고{" "}
            <Link href="/saju">만세력 사주 풀이</Link>에서 확인해 보세요.
          </p>
        </section>

        <section className="cta-band">
          <p>{animal.fullName}의 오늘은 어땠나요?</p>
          <h2>내 여덟 글자로 보는 정확한 사주</h2>
          <Link className="btn btn--primary btn--full" href="/saju" prefetch={false}>
            내 사주팔자 바로 확인하기
            <span className="btn__arrow">→</span>
          </Link>
        </section>

        <AdSlot variant="bottom" />

        <section className="card">
          <div className="card__head">
            <h2>다른 띠 오늘의 운세</h2>
            <Link className="card__sub" href="/zodiac" prefetch={false}>
              전체 보기 →
            </Link>
          </div>
          <div className="zodiac-grid">
            {others.map((item) => {
              const other = zodiacFortune(item, today);
              return (
                <Link
                  className="zodiac-chip"
                  href={`/zodiac/${item.key}`}
                  key={item.key}
                  prefetch={false}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <b>{item.name}</b>
                  <small>{other.score}</small>
                </Link>
              );
            })}
          </div>
        </section>

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
