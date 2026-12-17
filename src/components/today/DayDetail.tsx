"use client";

import type { DailyField, TodayFortune } from "@/lib/saju/types";
import ScoreBasis from "@/components/saju/result/ScoreBasis";
import LuckyGrid from "./LuckyGrid";

interface Props {
  fortune: TodayFortune;
  /**
   * 달력에서 고른 날짜의 상세 — 6대 분야는 점수만 보여 주고
   * 해설·행운은 위쪽 '선택한 날짜' 카드에서 자세히 봅니다.
   */
  compact?: boolean;
}

function FieldChip({ field }: { field: DailyField }) {
  return (
    <li className={`td-chip td-chip--${field.band.tone}`}>
      <span aria-hidden="true">{field.emoji}</span>
      <b>{field.label.replace("운", "")}</b>
      <em>{field.score}</em>
    </li>
  );
}

/**
 * 하루 운세 상세 — 종합 점수·핵심 한 줄·전체 흐름·하면 좋은 일·주의할 일.
 * (선택한 날짜 카드와 달력 상세에서 함께 씁니다)
 */
export default function DayDetail({ fortune, compact = false }: Props) {
  const summary = fortune.summary;
  const tone = fortune.band.tone;

  return (
    <div className="td-detail">
      <section className={`td-hero td-hero--${tone}`}>
        <div className="td-hero__top">
          <div className="td-hero__score">
            <strong>{fortune.score}</strong>
            <span>점</span>
            <em>{fortune.band.label}</em>
          </div>
          <div className="td-hero__meta">
            <small>
              일진 {fortune.ganja}({fortune.ganjaHanja}) · {fortune.sipsin}
            </small>
          </div>
        </div>

        <div className="td-hero__gauge" aria-hidden="true">
          <i style={{ width: `${fortune.score}%` }} />
        </div>

        {summary ? (
          <>
            <p className="td-hero__headline">{summary.headline}</p>
            <p className="td-hero__flow">{summary.flow}</p>
          </>
        ) : (
          <p className="td-hero__flow">
            {fortune.text} {fortune.zhiText}
          </p>
        )}

        <ScoreBasis breakdown={fortune.breakdown} label={`종합 ${fortune.score}점`} />
      </section>

      {summary ? (
        <div className="td-lists">
          <section className="td-list td-list--good">
            <h3>
              <span aria-hidden="true">✅</span> 하면 좋은 일
            </h3>
            <ul>
              {summary.good.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          <section className="td-list td-list--avoid">
            <h3>
              <span aria-hidden="true">⚠️</span> 주의할 일
            </h3>
            <ul>
              {summary.avoid.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {compact ? (
        fortune.fields && fortune.fields.length > 0 ? (
          <ul className="td-chips" aria-label="6대 분야 점수">
            {fortune.fields.map((field) => (
              <FieldChip field={field} key={field.key} />
            ))}
          </ul>
        ) : null
      ) : null}

      <LuckyGrid lucky={fortune.lucky} />
    </div>
  );
}
