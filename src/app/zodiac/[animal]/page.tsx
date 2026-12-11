import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/ads/AdSlot";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import {
  RELATION_NOTE,
  ZODIAC,
  josaEun,
  seoulToday,
  zodiacFortune,
  zodiacOf,
  type ZodiacPart,
} from "@/lib/zodiac";
import { zodiacStoryOf } from "@/lib/zodiac-content";
import { BRAND } from "@/lib/brand";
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
  const story = zodiacStoryOf(animal.key);
  const years = animal.birthYears.slice(0, 4).join("·");
  const lead = story?.lead ?? animal.traits;
  return {
    title: `${animal.fullName} 오늘의 운세 — 성격·출생연도·재물·애정운`,
    description: `${lead} ${animal.fullName}(${animal.hanja}, ${years}년생)의 오늘 운세와 출생연도, 입춘 경계에서 띠를 확인하는 법, 오늘 점수의 계산 기준까지 무료로 확인하세요.`,
    alternates: { canonical: `/zodiac/${animal.key}` },
    openGraph: {
      title: `${animal.fullName} 오늘의 운세`,
      description: lead,
      url: `/zodiac/${animal.key}`,
    },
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

/** 부호를 붙여 보여 줍니다 (+12, -14, 0) */
function signed(value: number): string {
  if (value > 0) return `+${value}`;
  return `${value}`;
}

export default async function ZodiacDetailPage({ params }: Params) {
  const { animal: key } = await params;
  const animal = zodiacOf(key);
  if (!animal) notFound();
  const story = zodiacStoryOf(animal.key);

  const today = seoulToday();
  const fortune = zodiacFortune(animal, today);
  const others = ZODIAC.filter((item) => item.key !== animal.key).slice(0, 6);
  const basis = fortune.scoreBasis;
  const boundary = story?.boundary;
  const birthYears = animal.birthYears.slice(0, 8);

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

        <section className="card" id="score-basis">
          <div className="card__head">
            <h2>오늘 점수는 이렇게 나왔어요</h2>
            <span className="card__sub">계산 기준 공개</span>
          </div>
          <p className="body">
            띠별 운세는 그날의 일진(일주)과 내 띠의 지지가 만나는 관계로 계산합니다.
            오늘 일진은 <b>{fortune.day.ganja}({fortune.day.hanja})</b>일이고,{" "}
            {animal.fullName}의 지지는 <b>{animal.zhi}({animal.hanja})</b>이에요.
          </p>
          <table className="mini-table">
            <thead>
              <tr>
                <th>항목</th>
                <th>값</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>기본 점수</td>
                <td>{basis.base}</td>
              </tr>
              <tr>
                <td>일진과의 관계 ({fortune.relationLabel})</td>
                <td>{signed(basis.relationPoints)}</td>
              </tr>
              <tr>
                <td>그날의 띠별 편차</td>
                <td>{signed(basis.dailyDelta)}</td>
              </tr>
              <tr>
                <td>
                  <b>합계</b>
                </td>
                <td>
                  <b>
                    {basis.adjusted
                      ? `${basis.raw} → ${fortune.score}점 (${basis.min}~${basis.max} 범위로 조정)`
                      : `${fortune.score}점`}
                  </b>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="body">{RELATION_NOTE[fortune.relationType]}</p>
          <p className="body">
            재물·애정·일·건강 네 가지 점수는 이 합계에서 <b>±7 안</b>에서 갈라집니다.
            난수를 쓰지 않으므로 같은 날 같은 띠는 새로고침하거나 다시 들어와도 같은
            점수가 나옵니다. 자세한 기준은{" "}
            <Link href="/guide#how">사주 안내 · 계산 기준</Link>에 정리해 두었어요.
          </p>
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

        {story ? (
          <>
            <article className="prose-card">
              <h2>{animal.fullName}, 어떤 사람인가요?</h2>
              <p className="prose-lead">{story.lead}</p>
              {story.personality.map((paragraph) => (
                <p key={paragraph.slice(0, 14)}>{paragraph}</p>
              ))}
              <ul className="tag-list" aria-label={`${animal.fullName}을 설명하는 말`}>
                {story.keywords.map((word) => (
                  <li key={word}>#{word}</li>
                ))}
              </ul>
            </article>

            <article className="prose-card">
              <h2>일상에서 자주 보이는 {animal.name}의 장면</h2>
              <p className="prose-lead">
                사주는 추상적인 말보다 생활의 장면으로 읽을 때 잘 남습니다. 아래는{" "}
                {animal.fullName}에게 자주 나타나는 모습이에요.
              </p>
              <div className="scene-list">
                {story.scenes.map((scene) => (
                  <div className="scene" key={scene.title}>
                    <b>{scene.title}</b>
                    <p>{scene.body}</p>
                  </div>
                ))}
              </div>
            </article>

            <article className="prose-card">
              <h2>일할 때와 사람 사이</h2>
              <h3>일할 때</h3>
              <p>{story.workStyle}</p>
              <h3>사람 사이</h3>
              <p>{story.relationStyle}</p>
              <h3>오늘의 습관</h3>
              <p>{story.ritual}</p>
              <p>
                <b>오늘 확인할 것</b> — {story.todayCheck}
              </p>
            </article>
          </>
        ) : null}

        <article className="prose-card" id="birth-year">
          <h2>{animal.fullName}는 몇 년생인가요</h2>
          <p className="prose-lead">
            {animal.fullName}는 12년마다 돌아옵니다. 최근 출생연도는{" "}
            {birthYears.join(" · ")}년생이고, 그 아래로 12년씩 거슬러 올라갑니다. 사주에서는
            한 해가 1월 1일이 아니라 <b>입춘(2월 4일경)</b>에 바뀌기 때문에, 1월이나 2월
            초에 태어났다면 앞 해의 띠일 수 있어요.
          </p>
          <h3>입춘 경계에서 띠를 확인하는 법</h3>
          {boundary ? (
            <>
              <p>
                {boundary.year}년 입춘은 <b>{boundary.lichun}</b>이었습니다. 그 시각을
                기준으로 해의 기둥이 바뀌어요.
              </p>
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>태어난 때</th>
                    <th>해의 기둥</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{boundary.before}</td>
                    <td>{boundary.beforeYear}</td>
                  </tr>
                  <tr>
                    <td>{boundary.after}</td>
                    <td>{boundary.afterYear}</td>
                  </tr>
                </tbody>
              </table>
              <p>{boundary.note}</p>
            </>
          ) : null}
          <p>
            음력설(설날)을 기준으로 띠를 보는 곳도 있습니다. 사주는 절기 기준이라 입춘과
            설날 사이(해마다 1월 말~2월 중순)에 태어난 경우 두 기준의 띠가 갈릴 수 있어요.
            어느 쪽이든 <b>태어난 날짜와 시각</b>을 정확히 넣으면 달서당은 입춘 기준으로
            계산합니다.
          </p>
          <p>
            <Link href="/guide#manseryeok">입춘·절기와 띠의 관계 더 읽기 →</Link>
          </p>
        </article>

        {story ? (
          <article className="prose-card">
            <h2>{animal.fullName} 자주 묻는 질문</h2>
            {story.faq.map((item) => (
              <details className="faq2" key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </article>
        ) : null}

        <section className="cta-band">
          <p>{animal.fullName} 하나로는 부족하다면</p>
          <h2>내 생년월일로 오늘을 정확히 보기</h2>
          <div className="cta-band__btns">
            <Link className="btn btn--primary btn--full" href="/today" prefetch={false}>
              생년월일로 내 오늘운세 보기
              <span className="btn__arrow">→</span>
            </Link>
            <Link className="btn btn--soft btn--full" href="/saju?start=form" prefetch={false}>
              내 사주 풀이 보기
              <span className="btn__arrow">→</span>
            </Link>
          </div>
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

        <p className="page-note">
          {BRAND.name}의 띠별 운세는 그날의 일진과 띠의 관계로 계산하는 참고용
          콘텐츠입니다. 사람의 하루를 띠 하나로 정하지는 않아요.
        </p>

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
