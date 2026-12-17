/**
 * 오늘의 운세 화면의 날짜 계산·요약 도우미.
 *
 * - 모든 날짜는 '한국 시간 기준 달력의 하루'로 다룹니다.
 *   (UTC 정오 기준으로 계산해 시간대·서머타임 영향을 받지 않습니다)
 * - 서버 컴포넌트에서도 브라우저에서도 같은 결과가 나옵니다.
 */
import type { DaySummary, FortuneDate, SeriesSummary } from "@/lib/saju/types";
import { seoulToday } from "@/lib/seoul-date";

export type Ymd = FortuneDate;

const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

/** 만세력 엔진이 계산할 수 있는 날짜 범위 */
export const ENGINE_MIN_YEAR = 1900;
export const ENGINE_MAX_YEAR = 2035;

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

/** UTC 정오로 고정한 Date — 날짜 더하기·요일 계산용 */
function noonUtc(ymd: Ymd): Date {
  return new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day, 12, 0, 0));
}

export function fromDate(date: Date): Ymd {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

export function todayYmd(base = new Date()): Ymd {
  const today = seoulToday(base);
  return { year: today.year, month: today.month, day: today.day };
}

export function addDays(ymd: Ymd, amount: number): Ymd {
  const date = noonUtc(ymd);
  date.setUTCDate(date.getUTCDate() + amount);
  return fromDate(date);
}

export function ymdKey(ymd: Ymd): string {
  return `${ymd.year}-${pad2(ymd.month)}-${pad2(ymd.day)}`;
}

export function sameYmd(a: Ymd | null, b: Ymd | null): boolean {
  if (!a || !b) return false;
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

export function weekdayIndex(ymd: Ymd): number {
  return noonUtc(ymd).getUTCDay();
}

/** "금" */
export function weekdayShort(ymd: Ymd): string {
  return WEEKDAY_KO[weekdayIndex(ymd)];
}

/** "금요일" */
export function weekdayLong(ymd: Ymd): string {
  return `${WEEKDAY_KO[weekdayIndex(ymd)]}요일`;
}

/** "12월 18일 (금)" */
export function shortLabel(ymd: Ymd): string {
  return `${ymd.month}월 ${ymd.day}일 (${weekdayShort(ymd)})`;
}

/** "2026년 12월 18일 금요일" */
export function longLabel(ymd: Ymd): string {
  return `${ymd.year}년 ${ymd.month}월 ${ymd.day}일 ${weekdayLong(ymd)}`;
}

/** 그 주 월요일 */
export function startOfWeek(ymd: Ymd): Ymd {
  const index = weekdayIndex(ymd);
  const back = index === 0 ? 6 : index - 1; // 일요일은 앞 주 월요일로
  return addDays(ymd, -back);
}

/** 그 주 월~일 7일 */
export function weekDates(ymd: Ymd): Ymd[] {
  const start = startOfWeek(ymd);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 그 달의 1일~말일 */
export function monthDates(year: number, month: number): Ymd[] {
  const count = daysInMonth(year, month);
  return Array.from({ length: count }, (_, i) => ({ year, month, day: i + 1 }));
}

/** 달력 격자(월요일 시작). 앞뒤 빈 칸은 null */
export function monthGrid(year: number, month: number): (Ymd | null)[] {
  const first: Ymd = { year, month, day: 1 };
  const firstIndex = weekdayIndex(first);
  const lead = firstIndex === 0 ? 6 : firstIndex - 1;
  const total = daysInMonth(year, month);
  const cells: (Ymd | null)[] = [];
  for (let i = 0; i < lead; i += 1) cells.push(null);
  for (let day = 1; day <= total; day += 1) cells.push({ year, month, day });
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = (year * 12 + (month - 1)) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** 만세력 엔진 범위 안의 날짜인지 */
export function inRange(ymd: Ymd): boolean {
  if (ymd.year < ENGINE_MIN_YEAR || ymd.year > ENGINE_MAX_YEAR) return false;
  return ymd.day >= 1 && ymd.day <= daysInMonth(ymd.year, ymd.month);
}

const CLOSING = {
  good: "중요한 일은 기운이 좋은 날에 몰아서 하면 수월해요.",
  steady: "하던 일을 이어 가면 안정적인 흐름이에요.",
  rest: "새로 벌이기보다 정리하고 쉬어 가는 쪽이 좋아요.",
};

function closingFor(average: number): string {
  if (average >= 75) return CLOSING.good;
  if (average >= 62) return CLOSING.steady;
  return CLOSING.rest;
}

/** 7일·한 달 점수 요약 — 평균·가장 좋은 날·쉬어 갈 날 + 한 문단 설명 */
export function summarizeDays(days: DaySummary[], kind: "week" | "month"): SeriesSummary {
  const usable = days.filter(Boolean);
  if (usable.length === 0) {
    return {
      days: [],
      average: 0,
      best: null,
      worst: null,
      upCount: 0,
      midCount: 0,
      downCount: 0,
      text: "아직 계산할 날짜가 없어요.",
    };
  }

  const total = usable.reduce((sum, day) => sum + day.score, 0);
  const average = Math.round(total / usable.length);

  let best = usable[0];
  let worst = usable[0];
  usable.forEach((day) => {
    if (day.score > best.score) best = day;
    if (day.score < worst.score) worst = day;
  });

  const upCount = usable.filter((day) => day.score >= 80).length;
  const downCount = usable.filter((day) => day.score < 55).length;
  const midCount = usable.length - upCount - downCount;

  const bestLabel = `${best.month}/${best.day}(${weekdayShort(best)})`;
  const worstLabel = `${worst.month}/${worst.day}(${weekdayShort(worst)})`;

  const text =
    kind === "week"
      ? `이번 주는 평균 ${average}점이에요. ${bestLabel}이 ${best.score}점으로 가장 좋고, ` +
        `${worstLabel}은 ${worst.score}점으로 가장 낮아요. ${closingFor(average)}`
      : `${usable[0].month}월은 평균 ${average}점이에요. 가장 좋은 날은 ${best.day}일(${best.score}점), ` +
        `가장 낮은 날은 ${worst.day}일(${worst.score}점)이에요. ` +
        `80점이 넘는 날이 ${upCount}일 있어요. ${closingFor(average)}`;

  return { days: usable, average, best, worst, upCount, midCount, downCount, text };
}
