/**
 * 한국 시간(Asia/Seoul) 기준 날짜 계산.
 * 서버(UTC)·브라우저 어디서 계산해도 같은 '서울 오늘'이 나오도록 한 곳에서 처리합니다.
 * (사주 결과의 오늘운세, 띠별 운세, 입력 검증의 미래 날짜 차단이 모두 이 값을 씁니다)
 */

export interface SeoulDate {
  year: number;
  month: number;
  day: number;
  /** "2026-12-11" */
  key: string;
  /** "2026년 12월 11일" */
  label: string;
  weekday: string;
}

export function seoulToday(base = new Date()): SeoulDate {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(base);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  const weekday = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    weekday: "long",
  }).format(base);
  return {
    year,
    month,
    day,
    key: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    label: `${year}년 ${month}월 ${day}일`,
    weekday,
  };
}

/** "2026-12-11" 형태의 KST 오늘 키 */
export function seoulDayKey(base = new Date()): string {
  return seoulToday(base).key;
}

/** 생년월일 비교용 숫자(YYYYMMDD) */
export function ymdNumber(year: number, month: number, day: number): number {
  return year * 10000 + month * 100 + day;
}
