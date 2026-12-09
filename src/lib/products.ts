/**
 * 무료 리포트 카탈로그.
 * 결제·코인 없이 누구나 열람합니다. (수익은 사이트 광고와 제휴 링크로만 발생)
 */

export type ReportType =
  | "saju"
  | "newyear"
  | "love"
  | "gunghap"
  | "daewoon"
  | "yeonwoon";

export type Accent = "peach" | "pink" | "mint" | "blue" | "lavender" | "yellow";

export interface Product {
  type: ReportType;
  /** 카드에 보이는 이름 */
  title: string;
  /** 카드 아래 한 줄 소개 */
  tagline: string;
  emoji: string;
  /** 카드 모서리에 크게 얹는 한자 */
  hanja: string;
  accent: Accent;
  /** 입력 폼 위에 보여 줄 안내 */
  lead: string;
}

export const PRODUCTS: Product[] = [
  {
    type: "saju",
    title: "사주 풀이",
    tagline: "성격·재물·직업·애정·건강 여덟 장",
    emoji: "📜",
    hanja: "命",
    accent: "yellow",
    lead: "태어난 여덟 글자로 성격·재물·직업·애정·건강까지 여덟 장으로 풀어 드려요.",
  },
  {
    type: "newyear",
    title: "2027 신년운세",
    tagline: "정미년, 내 흐름 미리보기",
    emoji: "🎊",
    hanja: "年",
    accent: "pink",
    lead: "2027 정미년, 재물·일·사랑·건강과 월별 흐름을 미리 짚어 드려요.",
  },
  {
    type: "love",
    title: "연애운",
    tagline: "이상형·결혼운·재회운 한 번에",
    emoji: "💗",
    hanja: "緣",
    accent: "peach",
    lead: "이상형부터 결혼운, 재회운까지 — 내 사주에 새겨진 인연의 결을 읽어요.",
  },
  {
    type: "gunghap",
    title: "궁합 풀이",
    tagline: "우리 둘, 몇 점일까?",
    emoji: "💞",
    hanja: "合",
    accent: "mint",
    lead: "두 사람의 생년월일로 기본 케미부터 부딪히는 지점과 맞추는 법까지 봐요.",
  },
  {
    type: "daewoon",
    title: "대운 풀이",
    tagline: "10년 단위 큰 흐름",
    emoji: "🎡",
    hanja: "運",
    accent: "blue",
    lead: "앞으로 80년을 10년 단위로 나눠, 언제 힘이 실리고 언제 쉬어야 하는지 알려 드려요.",
  },
  {
    type: "yeonwoon",
    title: "올해 월별운세",
    tagline: "달마다의 기회와 주의점",
    emoji: "🌙",
    hanja: "月",
    accent: "lavender",
    lead: "올해 남은 달과 내년 초, 달마다의 기회와 주의점을 짚어 드려요.",
  },
];

export function isReportType(value: string): value is ReportType {
  return PRODUCTS.some((product) => product.type === value);
}

export function productOf(type: string): Product | undefined {
  return PRODUCTS.find((product) => product.type === type);
}

/** 리포트 경로 */
export function reportPath(type: ReportType): string {
  return type === "saju" ? "/saju" : `/report/${type}`;
}

/**
 * 같은 사주면 같은 키가 나오도록 생년월일시로 만듭니다.
 * 예: 19990422-t6-f-sn
 */
export function reportTargetKey(input: {
  year: number;
  month: number;
  day: number;
  timeIndex: number;
  gender: string;
  calendar?: string;
  leap?: boolean;
}): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const cal = input.calendar === "lunar" ? "l" : "s";
  const leap = input.calendar === "lunar" && input.leap ? "y" : "n";
  return [
    `${input.year}${pad(input.month)}${pad(input.day)}`,
    `t${input.timeIndex}`,
    input.gender || "n",
    `${cal}${leap}`,
  ].join("-");
}

/** 오늘 날짜 키 (브라우저 저장용) */
export function dayKey(date = new Date()): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
