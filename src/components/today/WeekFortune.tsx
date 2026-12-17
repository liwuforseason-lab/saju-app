"use client";

import type { DaySummary } from "@/lib/saju/types";
import type { SeriesSummary } from "@/lib/saju/types";
import { sameYmd, weekdayShort, type Ymd } from "@/lib/saju/day-range";

interface Props {
  summary: SeriesSummary;
  rangeLabel: string;
  title: string;
  selected: Ymd;
  today: Ymd;
  onSelect: (date: Ymd) => void;
}

/**
 * 이번 주 운세 — 7일 점수 추이(막대)와 날마다의 한 줄 요약.
 * 막대나 날짜를 누르면 그날 운세로 넘어갑니다.
 */
export default function WeekFortune({ summary, rangeLabel, title, selected, today, onSelect }: Props) {
  const days = summary.days;

  if (days.length === 0) {
    return (
      <section className="card td-week">
        <div className="card__head">
          <h2>{title}</h2>
          <span className="card__sub">{rangeLabel}</span>
        </div>
        <p className="hint">이번 주 운세를 계산하지 못했어요. 잠시 후 다시 확인해 주세요.</p>
      </section>
    );
  }

  return (
    <section className="card td-week" id="td-week">
      <div className="card__head">
        <h2>{title}</h2>
        <span className="card__sub">{rangeLabel}</span>
      </div>

      <p className="td-week__text">{summary.text}</p>

      <div className="td-week__chart" role="group" aria-label={`${title} 일별 점수`}>
        {days.map((day) => {
          const date: Ymd = { year: day.year, month: day.month, day: day.day };
          const isSelected = sameYmd(date, selected);
          const isToday = sameYmd(date, today);
          const height = Math.max(10, Math.min(100, day.score));
          return (
            <button
              type="button"
              key={day.dateKey}
              className={`td-week__col td-week__col--${day.band.tone}${isSelected ? " is-selected" : ""}${
                isToday ? " is-today" : ""
              }`}
              onClick={() => onSelect(date)}
              aria-pressed={isSelected}
              aria-label={`${day.month}월 ${day.day}일 ${weekdayShort(date)}요일 ${day.score}점`}
            >
              <b>{day.score}</b>
              <span className="td-week__bar">
                <i style={{ height: `${height}%` }} />
              </span>
              <small>{weekdayShort(date)}</small>
              <em>{day.day}</em>
            </button>
          );
        })}
      </div>

      <ul className="td-week__list">
        {days.map((day) => {
          const date: Ymd = { year: day.year, month: day.month, day: day.day };
          const isSelected = sameYmd(date, selected);
          return (
            <li key={day.dateKey} className={isSelected ? "is-selected" : undefined}>
              <button type="button" onClick={() => onSelect(date)} aria-pressed={isSelected}>
                <span className="td-week__date">
                  {day.day}일({weekdayShort(date)})
                </span>
                <span className={`td-week__score td-week__score--${day.band.tone}`}>
                  {day.score}점
                </span>
                <span className="td-week__headline">{day.headline}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
