import type { TimeOption } from "@/lib/saju/types";

/**
 * 폼에 표시하는 12시간(시주) 라벨.
 * 엔진의 ZHI_HOUR_LABEL 과 같은 값이며, 폼 화면은 엔진(만세력 라이브러리)을
 * 미리 내려받지 않도록 이 표를 사용합니다. 값이 바뀌면 엔진도 함께 맞춰 주세요.
 */
export const TIME_OPTIONS: TimeOption[] = [
  { index: 0, label: "자시", hanja: "子", range: "23~01시" },
  { index: 1, label: "축시", hanja: "丑", range: "01~03시" },
  { index: 2, label: "인시", hanja: "寅", range: "03~05시" },
  { index: 3, label: "묘시", hanja: "卯", range: "05~07시" },
  { index: 4, label: "진시", hanja: "辰", range: "07~09시" },
  { index: 5, label: "사시", hanja: "巳", range: "09~11시" },
  { index: 6, label: "오시", hanja: "午", range: "11~13시" },
  { index: 7, label: "미시", hanja: "未", range: "13~15시" },
  { index: 8, label: "신시", hanja: "申", range: "15~17시" },
  { index: 9, label: "유시", hanja: "酉", range: "17~19시" },
  { index: 10, label: "술시", hanja: "戌", range: "19~21시" },
  { index: 11, label: "해시", hanja: "亥", range: "21~23시" },
];

/** 출생시간 입력 방식 (모든 사주 화면 공통) */
export type TimeInputMode = "sijin" | "clock" | "band" | "unknown";

export const TIME_INPUT_MODE_KEY = "dalseodang:time-mode";

export const TIME_MODES: { mode: TimeInputMode; label: string; hint: string }[] = [
  { mode: "sijin", label: "시진으로 고르기", hint: "자시~해시" },
  { mode: "clock", label: "시·분으로 넣기", hint: "오전·오후" },
  { mode: "band", label: "대략 시간대", hint: "새벽·아침·낮·저녁·밤" },
  { mode: "unknown", label: "시간 모름", hint: "6글자로 풀이" },
];

/**
 * 대략 시간대 → 시진 하나로 계산합니다.
 * (엔진은 시진의 가운데 시각만 쓰기 때문에, 시간대를 고르면 그 시간대의
 *  가운데 시각이 들어 있는 시진으로 확정됩니다. 화면에도 같은 기준을 적어 둡니다.)
 */
export interface TimeBand {
  key: string;
  label: string;
  emoji: string;
  range: string;
  /** 계산에 쓰이는 시진 index */
  index: number;
}

export const TIME_BANDS: TimeBand[] = [
  { key: "dawn", label: "새벽", emoji: "🌌", range: "00~05시", index: 2 },
  { key: "morning", label: "아침", emoji: "🌅", range: "05~09시", index: 4 },
  { key: "day", label: "낮", emoji: "☀️", range: "09~14시", index: 6 },
  { key: "evening", label: "저녁", emoji: "🌇", range: "14~19시", index: 8 },
  { key: "night", label: "밤", emoji: "🌙", range: "19~24시", index: 11 },
];

/** 지지 시간대의 가운데 시각(엔진 TIME_MID_HOUR 와 같은 값). 자시만 00:30. */
export const TIME_MID_HOUR = [0.5, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];

/** 24시간제 시각 → 시진 index (23시대는 자시, 00시대도 자시) */
export function clockToTimeIndex(hour24: number): number {
  const hour = ((Math.floor(hour24) % 24) + 24) % 24;
  if (hour === 23) return 0;
  return Math.floor((hour + 1) / 2) % 12;
}

/** 시진 index → 가운데 시각(오전·오후 입력 칸을 되살릴 때 사용) */
export function timeIndexToClock(index: number): { hour24: number; minute: number } {
  const mid = TIME_MID_HOUR[Math.min(11, Math.max(0, index))] ?? 12;
  return { hour24: Math.floor(mid), minute: Math.round((mid % 1) * 60) };
}

/** 24시간제 시각을 "오전 7시 30분" 처럼 */
export function clockLabel(hour24: number, minute = 0): string {
  const am = hour24 < 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minuteText = minute ? ` ${minute}분` : "";
  return `${am ? "오전" : "오후"} ${hour12}시${minuteText}`;
}

/** 시간대(대략) 고르기에서 어느 시진으로 계산되는지 안내 문구 */
export function bandToHint(band: TimeBand): string {
  const option = TIME_OPTIONS[band.index];
  return `${band.label}(${band.range}) → ${option.label}(${option.range}) 기준`;
}

export function timeOptionOf(index: number): TimeOption | null {
  if (index < 0 || index > 11) return null;
  return TIME_OPTIONS[index];
}
