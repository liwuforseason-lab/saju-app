import { seoulToday, ymdNumber } from "./seoul-date";
import { UNSET, YEAR_MAX, YEAR_MIN } from "./form";

/**
 * 입력한 생년월일이 계산 가능한지 확인합니다.
 * - 연·월·일을 고르지 않았으면 계산하지 않습니다.
 * - 2월 30일처럼 달력에 없는 날짜는 임의로 바꾸지 않고 오류로 알려 줍니다.
 * - 오늘(한국 시간) 이후 날짜는 막습니다. (음력은 양력 변환 후 같은 함수로 확인)
 */
export interface BirthLike {
  calendar: "solar" | "lunar";
  leap: boolean;
  year: number;
  month: number;
  day: number;
}

export interface SolarLike {
  year: number;
  month: number;
  day: number;
}

export function daysInSolarMonth(year: number, month: number): number {
  if (!year || !month) return 31;
  return new Date(year, month, 0).getDate();
}

export function validateBirth(birth: BirthLike): string | null {
  if (
    !birth.year ||
    !birth.month ||
    !birth.day ||
    birth.year === UNSET ||
    birth.month === UNSET ||
    birth.day === UNSET
  ) {
    return "태어난 연·월·일을 모두 선택해 주세요.";
  }
  if (birth.year < YEAR_MIN || birth.year > YEAR_MAX) {
    return `연도는 ${YEAR_MIN}년부터 ${YEAR_MAX}년 사이에서 선택해 주세요.`;
  }
  if (birth.month < 1 || birth.month > 12) {
    return "태어난 달을 다시 선택해 주세요.";
  }
  if (birth.calendar === "solar") {
    const last = daysInSolarMonth(birth.year, birth.month);
    if (birth.day < 1 || birth.day > last) {
      return `${birth.month}월 ${birth.day}일은 달력에 없는 날짜예요. ${birth.month}월은 ${last}일까지 있어요.`;
    }
  } else if (birth.day < 1 || birth.day > 30) {
    return "음력 날짜는 1일부터 30일 사이에서 선택해 주세요.";
  }
  return null;
}

/** 양력으로 환산된 날짜가 오늘(한국 시간)보다 뒤면 막습니다. */
export function futureBirthMessage(solar: SolarLike): string | null {
  const today = seoulToday();
  if (ymdNumber(solar.year, solar.month, solar.day) > ymdNumber(today.year, today.month, today.day)) {
    return `아직 태어나지 않은 날짜예요. 오늘(${today.label})까지의 날짜로만 볼 수 있어요.`;
  }
  return null;
}
