"use client";

import type { DaySummary, SeriesSummary, TodayFortune } from "@/lib/saju/types";
import {
  inRange,
  longLabel,
  monthGrid,
  sameYmd,
  weekdayShort,
  ymdKey,
  type Ymd,
} from "@/lib/saju/day-range";
import DayDetail from "./DayDetail";

interface Props {
  year: number;
  month: number;
  summary: SeriesSummary;
  selected: Ymd;
  today: Ymd;
  /** 달력에서 마지막으로 누른 날짜와 그 운세 */
  detail: { date: Ymd; fortune: TodayFortune } | null;
  onDayTap: (date: Ymd) => void;
  onSelect: (date: Ymd) => void;
  onMonthChange: (delta: number) => void;
}

/**
 * 이번 달 운세 + 월별 운세 달력.
 * 달력 칸마다 그날의 점수를 보여 주고, 날짜를 누르면
 * 지난 날짜·앞으로의 날짜 모두 그날 운세를 아래에 펼쳐 보여 줍니다.
 */
export default function MonthCalendar({
  year,
  month,
  summary,
  selected,
  today,
  detail,
  onDayTap,
  onSelect,
  onMonthChange,
}: Props) {
  const cells = monthGrid(year, month);
  const scoreOf = new Map<string, DaySummary>();
  summary.days.forEach((day) => scoreOf.set(day.dateKey, day));

  const minReached = !inRange({ year: year - 1, month, day: 1 });
  const maxReached = !inRange({ year: year + 1, month, day: 1 });

  return (
    <section className="card td-month" id="td-month">
      <div className="card__head td-month__head">
        <div>
          <h2>{month}월 운세</h2>
          <span className="card__sub">날짜를 누르면 그날 운세를 볼 수 있어요</span>
        </div>
        <div className="td-month__nav">
          <button
            type="button"
            onClick={() => onMonthChange(-1)}
            aria-label="이전 달"
            disabled={minReached}
          >
            ‹
          </button>
          <span>
            {year}.{month < 10 ? `0${month}` : month}
          </span>
          <button
            type="button"
            onClick={() => onMonthChange(1)}
            aria-label="다음 달"
            disabled={maxReached}
          >
            ›
          </button>
        </div>
      </div>

      <p className="td-week__text">{summary.text}</p>

      <div className="td-cal" role="grid" aria-label={`${year}년 ${month}월 운세 달력`}>
        <div className="td-cal__head" role="row">
          {["월", "화", "수", "목", "금", "토", "일"].map((day) => (
            <span role="columnheader" key={day}>
              {day}
            </span>
          ))}
        </div>
        <div className="td-cal__body">
          {cells.map((date, index) => {
            if (!date) {
              return <span className="td-cal__cell td-cal__cell--empty" key={`empty-${index}`} />;
            }
            const day = scoreOf.get(ymdKey(date));
            const isToday = sameYmd(date, today);
            const isSelected = sameYmd(date, selected);
            const isFocused = detail ? sameYmd(date, detail.date) : false;
            const tone = day ? day.band.tone : "mid";
            return (
              <button
                type="button"
                key={ymdKey(date)}
                className={
                  `td-cal__cell td-cal__cell--${tone}` +
                  (isToday ? " is-today" : "") +
                  (isSelected ? " is-selected" : "") +
                  (isFocused ? " is-focused" : "")
                }
                onClick={() => onDayTap(date)}
                aria-label={`${month}월 ${date.day}일 ${weekdayShort(date)}요일 ${day ? day.score + "점" : ""}`}
              >
                <b>{date.day}</b>
                <small>{day ? day.score : ""}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="td-cal__legend">
        <span className="td-cal__legend-item td-cal__legend-item--up">80점 이상</span>
        <span className="td-cal__legend-item td-cal__legend-item--mid">55~79점</span>
        <span className="td-cal__legend-item td-cal__legend-item--down">55점 미만</span>
      </div>

      {detail ? (
        <div className="td-cal__detail">
          <div className="td-cal__detail-head">
            <b>{longLabel(detail.date)}</b>
            <button
              type="button"
              className="btn btn--soft btn--sm"
              onClick={() => onSelect(detail.date)}
            >
              위 카드로 보기
            </button>
          </div>
          <DayDetail fortune={detail.fortune} compact />
        </div>
      ) : (
        <p className="hint">
          날짜를 누르면 그날의 일진·점수·6대 분야·행운 정보가 여기에 나와요. 지난 날짜도, 앞으로의
          날짜도 볼 수 있어요.
        </p>
      )}
    </section>
  );
}
