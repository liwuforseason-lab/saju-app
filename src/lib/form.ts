import type { SajuInput, SajuResult } from "@/lib/saju/types";

export interface FormState {
  name: string;
  gender: SajuInput["gender"];
  calendar: SajuInput["calendar"];
  leap: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex: number;
}

export const YEAR_MIN = 1900;
export const YEAR_MAX = 2035;

/** 아직 고르지 않은 값 (연·월·일) */
export const UNSET = 0;

/**
 * 처음 열었을 때는 날짜를 고르지 않은 상태로 둡니다.
 * 예전에는 2000-01-01이 실제 선택값으로 들어 있어 예시를 그대로 제출하기 쉬웠습니다.
 */
export const DEFAULT_FORM: FormState = {
  name: "",
  gender: "n",
  calendar: "solar",
  leap: false,
  year: UNSET,
  month: UNSET,
  day: UNSET,
  timeIndex: -1,
};

export function isDateComplete(value: { year: number; month: number; day: number }): boolean {
  return value.year > 0 && value.month > 0 && value.day > 0;
}

export function pad2(n: number): string {
  return (n < 10 ? "0" : "") + n;
}

export const WEEK_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

/** 결과 상단에 쓰는 날짜 요약: "양력 1999.04.22 · 음력 1999.03.07 · 사시 09~11시" */
export function dateSummary(
  result: SajuResult,
  timeLabel?: { label: string; range: string },
): string {
  const parts = [
    `양력 ${result.solar.year}.${pad2(result.solar.month)}.${pad2(result.solar.day)}`,
  ];
  if (result.lunar) {
    parts.push(
      `음력 ${result.lunar.year}.${pad2(result.lunar.month)}.${pad2(result.lunar.day)}${
        result.lunar.leap ? "(윤)" : ""
      }`,
    );
  }
  if (result.hasTime && timeLabel) {
    parts.push(`${timeLabel.label} ${timeLabel.range}`);
  }
  return parts.join(" · ");
}

/** 결과 → 저장용 생년월일 (엔진 결과의 input 에는 연·월·일이 없어 따로 만듭니다) */
export function birthFromResult(result: SajuResult): {
  name: string;
  gender: SajuInput["gender"];
  calendar: SajuInput["calendar"];
  leap: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex: number;
} {
  const lunarInput = result.input.calendar === "lunar" && result.lunar;
  return {
    name: result.input.name,
    gender: result.input.gender,
    calendar: result.input.calendar,
    leap: result.input.leap,
    year: lunarInput ? result.lunar!.year : result.solar.year,
    month: lunarInput ? result.lunar!.month : result.solar.month,
    day: lunarInput ? result.lunar!.day : result.solar.day,
    timeIndex: result.input.timeIndex,
  };
}

/** 쿼리스트링 → 폼 상태. y/m/d 가 없으면 null (예전에 공유된 링크를 읽을 때만 사용) */
export function formFromSearchParams(
  params: Pick<URLSearchParams, "get" | "has">,
): FormState | null {
  const y = parseInt(params.get("y") ?? "", 10);
  const m = parseInt(params.get("m") ?? "", 10);
  const d = parseInt(params.get("d") ?? "", 10);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return null;
  }

  const calendar = params.get("cal") === "lunar" ? "lunar" : "solar";
  const genderRaw = params.get("g");
  const gender = genderRaw === "m" ? "m" : genderRaw === "f" ? "f" : "n";
  const timeRaw = params.has("t") ? parseInt(params.get("t") ?? "-1", 10) : -1;

  return {
    name: (params.get("n") ?? "").slice(0, 12),
    gender,
    calendar,
    leap: calendar === "lunar" && params.get("leap") === "1",
    year: Math.min(YEAR_MAX, Math.max(YEAR_MIN, y)),
    month: Math.min(12, Math.max(1, m)),
    day: Math.min(31, Math.max(1, d)),
    timeIndex: Number.isFinite(timeRaw)
      ? Math.max(-1, Math.min(11, timeRaw))
      : -1,
  };
}
