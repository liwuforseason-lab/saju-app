"use client";

import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

/**
 * 결과 최상단 핵심 요약 — 스크롤하기 전에 '내 사주가 어떤지'를 한눈에.
 * (일간 · 오행 · 오늘 · 올해 네 칸)
 */
export default function ResultSummary({ engine, result }: Props) {
  const gan = result.pillars.day.gan;
  const ganElem = result.pillars.day.ganElem;
  const elemInfo = engine.ELEM_INFO[ganElem];
  const o = result.ohaeng;
  const today = result.today;
  const year = result.years[0];

  return (
    <section className="result-hero" id="summary" aria-label="핵심 요약">
      <p className="result-hero__kicker">핵심 요약</p>
      <h2 className="result-hero__headline">{result.ilgan.title}</h2>
      <p className="result-hero__lead">{result.ilgan.oneLine}</p>

      <div className="result-hero__grid">
        <div className="result-hero__cell">
          <span className="result-hero__label">일간(나)</span>
          <b className="result-hero__value">
            {gan}
            <small>({result.dayGanHanja})</small>
          </b>
          <span className="result-hero__note" style={{ color: elemInfo.color }}>
            {ganElem} · {result.strength}
          </span>
        </div>
        <div className="result-hero__cell">
          <span className="result-hero__label">오행</span>
          <b className="result-hero__value">
            {o.strongest}
            <small> 강함</small>
          </b>
          <span className="result-hero__note">
            {o.missing.length ? `${o.missing.join("·")} 없음` : `가장 약한 ${o.weakest}`}
          </span>
        </div>
        <div className="result-hero__cell">
          <span className="result-hero__label">오늘</span>
          <b className="result-hero__value">
            {today ? `${today.score}` : "-"}
            <small>점</small>
          </b>
          <span className="result-hero__note" data-tone={today?.band.tone ?? "mid"}>
            {today ? today.band.label : "계산 불가"}
          </span>
        </div>
        <div className="result-hero__cell">
          <span className="result-hero__label">{year ? `${year.year}년` : "올해"}</span>
          <b className="result-hero__value">
            {year ? `${year.score}` : "-"}
            <small>점</small>
          </b>
          <span className="result-hero__note" data-tone={year?.band.tone ?? "mid"}>
            {year ? year.band.label : "계산 불가"}
          </span>
        </div>
      </div>
    </section>
  );
}
