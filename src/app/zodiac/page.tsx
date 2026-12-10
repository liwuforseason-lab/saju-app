import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { seoulToday, todaysZodiac } from "@/lib/zodiac";

/**
 * 띠별 목록은 '한국 시간 오늘'의 일진으로 계산합니다.
 * ISR 캐시(30분)를 쓰면 자정을 넘긴 사본이 남아 날짜·점수가 엇갈리므로
 * 요청마다 그리게 했습니다.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "띠별 운세 — 오늘의 12띠 운세·재물운·애정운",
  description:
    "오늘의 일진으로 보는 12띠 운세. 쥐띠부터 돼지띠까지 오늘의 기운과 재물·애정·일·건강운, 행운의 색과 숫자까지 무료로 확인하세요.",
  alternates: { canonical: "/zodiac" },
};

export default function ZodiacPage() {
  const today = seoulToday();
  const list = todaysZodiac(today);

  return (
    <>
      <main className="app app--wide">
        <SiteHeader back title="띠별 운세" />

        <section className="page-hero">
          <p className="page-hero__kicker">
            {today.label} {today.weekday} · 일진 {list[0]?.day.ganja}
            {list[0] ? `(${list[0].day.hanja})` : ""}
          </p>
          <h1>
            오늘의 <em>띠별 운세</em>
          </h1>
          <p>
            태어난 해의 띠로 보는 오늘의 기운이에요. 내 띠를 눌러 재물·애정·일·건강운과
            행운의 색까지 확인해 보세요. 매일 새로 바뀝니다.
          </p>
        </section>

        <AdSlot variant="top" />

        <section aria-label="오늘의 12띠 운세">
          <ol className="zodiac-list">
            {list.map((fortune, index) => (
              <li key={fortune.animal.key}>
                <Link className="zodiac-row" href={`/zodiac/${fortune.animal.key}`} prefetch={false}>
                  <span className="zodiac-row__rank">{index + 1}</span>
                  <span className="zodiac-row__emoji" aria-hidden="true">
                    {fortune.animal.emoji}
                  </span>
                  <span className="zodiac-row__body">
                    <b>
                      {fortune.animal.fullName}
                      <span className="zodiac-row__hanja">{fortune.animal.hanja}</span>
                    </b>
                    <small>{fortune.headline}</small>
                    <span className="zodiac-row__bar" aria-hidden="true">
                      <i style={{ width: `${fortune.score}%` }} />
                    </span>
                  </span>
                  <span className={`zodiac-row__score tone-${fortune.tone}`}>
                    {fortune.score}
                    <small>점</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="prose-card">
          <h2>띠별 운세는 이렇게 봅니다</h2>
          <p>
            띠는 태어난 해의 지지(地支)를 열두 동물로 나타낸 것이에요. 다만 사주에서는 한 해가
            1월 1일이 아니라 <b>입춘(2월 4일경)</b>에 바뀌므로, 1~2월 초에 태어났다면 앞 해의
            띠로 볼 수 있어요. 쥐·소·호랑이·토끼·용·뱀·말·양·원숭이·닭·개·돼지가 열두 해를
            돌아가며 반복되고, 같은 띠라도 태어난 달·날·시에 따라 사주는 전혀 달라집니다.
          </p>
          <p>
            달서당의 띠별 운세는 그날의 일진(일주)과 내 띠의 지지가 만나는 관계를 봅니다.
            육합(六合)·삼합(三合)처럼 힘이 모이는 날은 사람과 일이 자연스럽게 이어지고,
            충(沖)·원진(怨嗔)이 스치는 날은 급하게 밀기보다 한 박자 쉬어 가는 게 좋아요.
          </p>
          <p>
            다만 띠별 운세는 어디까지나 큰 흐름이에요. 내 사주 전체와 오늘의 정확한
            흐름이 궁금하다면 생년월일을 넣고{" "}
            <Link href="/saju">만세력 사주 풀이</Link>를 무료로 확인해 보세요.
          </p>
        </section>

        <section className="cta-band">
          <p>띠 하나로는 부족하다면</p>
          <h2>내 여덟 글자로 보는 정확한 오늘</h2>
          <Link className="btn btn--primary btn--full" href="/saju" prefetch={false}>
            내 사주팔자 바로 확인하기
            <span className="btn__arrow">→</span>
          </Link>
        </section>

        <AdSlot variant="bottom" />

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
