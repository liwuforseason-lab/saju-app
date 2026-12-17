"use client";

import { useEffect, useRef, useState } from "react";
import AdSlot from "@/components/ads/AdSlot";
import SiteFooter from "@/components/SiteFooter";
import BottomTabs from "@/components/kid/BottomTabs";
import ShareMenu from "@/components/share/ShareMenu";
import { dateSummary } from "@/lib/form";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";
import type { ShareImageData } from "@/lib/share-image";
import ResultSummary from "./result/ResultSummary";
import Section, { requestOpenSection, SectionProvider } from "./result/Section";
import FirstReadingCard from "./result/FirstReadingCard";
import PillarsCard from "./result/PillarsCard";
import OhaengCard from "./result/OhaengCard";
import BasisCard from "./result/BasisCard";
import IlganCard from "./result/IlganCard";
import FortuneCard from "./result/FortuneCard";
import YearsCard from "./result/YearsCard";
import TodayCard from "./result/TodayCard";
import DeepReportCard from "./result/DeepReportCard";
import ItemsCard from "./result/ItemsCard";
import GunghapCard from "./result/GunghapCard";
import BoardCta from "./result/BoardCta";
import ShareCard from "./result/ShareCard";
import ResultActions from "./result/ResultActions";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
  onRestart: () => void;
}

/** 결과 목차 — 누르면 그 항목으로 이동하며 펼쳐집니다. */
const TOC: { id: string; label: string }[] = [
  { id: "reading", label: "한 줄 요약" },
  { id: "pillars", label: "사주팔자" },
  { id: "ohaeng", label: "오행" },
  { id: "ilgan", label: "나(일간)" },
  { id: "fortune", label: "올해 운" },
  { id: "years", label: "세운" },
  { id: "deep", label: "심화 해설" },
  { id: "today", label: "오늘 운세" },
  { id: "items", label: "색·소재" },
  { id: "gunghap", label: "궁합" },
  { id: "basis", label: "계산 기준" },
  { id: "share", label: "공유" },
];

/** 공유 이미지에 넣을 값 — 개인정보(이름·생년월일·시간)는 넣지 않습니다. */
function imageOf(result: SajuResult): ShareImageData {
  return {
    dayGanja: result.pillars.day.gan + result.pillars.day.zhi,
    dayHanja: result.dayGanHanja + result.dayZhiHanja,
    strongest: result.ohaeng.strongest,
    weakest: result.ohaeng.weakest,
    todayScore: result.today?.score ?? null,
    todayLabel: result.today?.band.label ?? "",
    todayGanja: result.today?.ganja ?? "",
  };
}

export default function ResultScreen({ engine, result, onRestart }: Props) {
  const rootRef = useRef<HTMLElement | null>(null);
  /** null = 아직 전체 지정 전, true/false = 전체 펼침/접힘 */
  const [openAll, setOpenAll] = useState<boolean | null>(null);
  const [signal, setSignal] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);

  const applyAll = (value: boolean) => {
    setOpenAll(value);
    setSignal((prev) => prev + 1);
  };

  // 카드가 스크롤에 맞춰 나타나는 모션 (기존 사이트와 동일한 효과)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const cards = Array.from(root.querySelectorAll<HTMLElement>(".reveal"));
    cards.slice(0, 2).forEach((card) => card.classList.add("is-visible"));

    if (!("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );

    cards.forEach((card) => observer.observe(card));

    const safety = setTimeout(() => {
      cards.forEach((card) => card.classList.add("is-visible"));
    }, 2800);

    return () => {
      observer.disconnect();
      clearTimeout(safety);
    };
  }, []);

  const jump = (id: string) => {
    requestOpenSection(id);
    setTocOpen(false);
    const target = document.getElementById(id);
    if (!target) return;
    // 고정된 머리(제목 줄)에 가리지 않도록 살짝 위 여백을 둡니다.
    const top = target.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const timeLabel =
    result.hasTime && result.input.timeIndex >= 0
      ? engine.TIME_OPTIONS[result.input.timeIndex]
      : undefined;

  const title = result.input.name
    ? `${result.input.name} 님의 사주`
    : "나의 사주";

  const image = imageOf(result);

  return (
    <section
      className="screen is-active"
      id="screen-result"
      data-screen="result"
      ref={rootRef}
    >
      <div className="screen-head screen-head--result">
        <button className="icon-btn" type="button" aria-label="다시 하기" onClick={onRestart}>
          ←
        </button>
        <div>
          <p className="kicker">{dateSummary(result, timeLabel)}</p>
          <h2>{title}</h2>
        </div>
        <ShareMenu
          title="달서당 — 만세력 사주 풀이"
          description="여덟 글자로 보는 내 사주와 오늘의 기운. 무료로 확인해 보세요."
          getUrl={() => `${window.location.origin}/saju`}
          buttonTitle="내 사주도 보기"
          summaryText={engine.summaryText(result).split(`${result.input.name} 님의 `).join("나의 ")}
          image={image}
          label="공유"
          variant="soft"
          align="right"
          className="share-menu--head"
        />
      </div>

      <ResultSummary engine={engine} result={result} />

      <ResultActions engine={engine} result={result} image={image} />

      {/* 목차 + 전체 펼치기/접기 */}
      <div className="result-toolbar">
        <button
          type="button"
          className="result-toolbar__toc"
          aria-expanded={tocOpen}
          onClick={() => setTocOpen((prev) => !prev)}
        >
          목차 <span aria-hidden="true">{tocOpen ? "▴" : "▾"}</span>
        </button>
        <div className="result-toolbar__all">
          <button type="button" className="btn btn--line btn--sm" onClick={() => applyAll(true)}>
            전체 펼치기
          </button>
          <button type="button" className="btn btn--line btn--sm" onClick={() => applyAll(false)}>
            전체 접기
          </button>
        </div>
      </div>

      {tocOpen ? (
        <nav className="result-toc" aria-label="결과 목차">
          {TOC.map((item) => (
            <button
              key={item.id}
              type="button"
              className="result-toc__item"
              onClick={() => jump(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}

      <SectionProvider openAll={openAll} signal={signal}>
        <Section
          id="reading"
          title="내 사주 한 줄 요약"
          sub="계산값으로 읽은 근거"
          className="card--reading"
        >
          <FirstReadingCard engine={engine} result={result} />
        </Section>

        <Section
          id="pillars"
          title={<>사주팔자 <span className="card__small">四柱八字</span></>}
          aside={
            result.jieqi ? (
              <span className="chip chip--ghost">
                {result.jieqi.prevName} ~ {result.jieqi.nextName}
              </span>
            ) : null
          }
          className="card--pillars"
        >
          <PillarsCard engine={engine} result={result} />
        </Section>

        <Section
          id="ohaeng"
          title={<>오행의 균형 <span className="card__small">五行</span></>}
          sub={`${result.ohaeng.total}글자 · 양 ${result.ohaeng.yang} 음 ${result.ohaeng.yin}`}
        >
          <OhaengCard engine={engine} result={result} />
        </Section>

        <Section
          id="ilgan"
          title="성격과 강점"
          sub={`${result.dayGan}일간(${result.dayGanHanja}) · ${result.strength}`}
          className="card--ilgan"
        >
          <IlganCard engine={engine} result={result} />
        </Section>

        <Section
          id="fortune"
          title="올해의 세 가지 운"
          sub="2026 병오년 기준"
          defaultOpen={false}
        >
          <FortuneCard result={result} />
        </Section>

        <Section id="years" title="2026 · 2027년 흐름" sub="세운(歲運)" defaultOpen={false}>
          <YearsCard result={result} />
        </Section>

        <Section
          id="deep"
          title={<>심화 사주 해설 <span className="card__small">무료</span></>}
          sub="회원가입 없이 전체 열람"
          defaultOpen={false}
          className="deep-card"
        >
          <DeepReportCard engine={engine} result={result} />
        </Section>

        <Section
          id="today"
          title="오늘의 운세"
          sub={result.today ? `${result.today.date} · ${result.today.ganjaHanja}일` : "계산 불가"}
          className="card--today"
        >
          <TodayCard result={result} />
        </Section>

        <Section
          id="items"
          title="색·소재 참고 목록"
          sub="부족한 기운 살펴보기"
          defaultOpen={false}
          className="card--items"
        >
          <ItemsCard engine={engine} result={result} />
        </Section>

        <Section
          id="gunghap"
          title={<>궁합 보기 <span className="card__small">宮合</span></>}
          sub="상대의 기운과 맞춰보기"
          defaultOpen={false}
        >
          <GunghapCard engine={engine} result={result} />
        </Section>

        <Section
          id="basis"
          title={<>계산 기준 <span className="card__small">基準</span></>}
          sub={result.hasTime ? "출생시간 포함(8글자)" : "출생시간 모름(6글자)"}
          defaultOpen={false}
        >
          <BasisCard result={result} />
        </Section>
      </SectionProvider>

      <AdSlot variant="top" />

      <BoardCta engine={engine} result={result} />

      <ShareCard engine={engine} result={result} image={image} />

      <AdSlot variant="bottom" />

      <div className="signoff reveal">
        <picture>
          <source srcSet="/assets/dalbit/scholar-rabbit.webp" type="image/webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/dalbit/scholar-rabbit.jpg"
            alt="달빛 서재의 옥토끼 도사"
            width={104}
            height={104}
            loading="lazy"
          />
        </picture>
        <p>오늘도 좋은 기운이 함께하길 바랄게요.</p>
      </div>

      <SiteFooter />
      <BottomTabs />
    </section>
  );
}
