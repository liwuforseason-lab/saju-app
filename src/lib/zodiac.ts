/**
 * 띠별 운세.
 * 오늘의 일진(일주)과 각 띠의 지지 관계(합·충·원진)를 기준으로,
 * 날짜와 띠로만 결정되는(같은 날 같은 띠 → 같은 결과) 운세를 만듭니다.
 * 숏폼에서 "이번 주 ○○띠"로 유입된 사람이 바로 확인할 수 있는 화면입니다.
 */

import { computeSaju } from "@/lib/saju";
import type { BandTone } from "@/lib/saju/types";

export interface ZodiacAnimal {
  key: string;
  /** "쥐" */
  name: string;
  /** "쥐띠" */
  fullName: string;
  /** 지지 한자 "子" */
  hanja: string;
  /** 지지 "자" */
  zhi: string;
  emoji: string;
  /** 한 줄 성격 */
  traits: string;
  strengths: string[];
  caution: string;
  /** 잘 맞는 띠 (삼합) */
  friends: string[];
  /** 부딪히기 쉬운 띠 (충) */
  rival: string;
  birthYears: number[];
}

const RAW: Omit<ZodiacAnimal, "birthYears">[] = [
  {
    key: "rat",
    name: "쥐",
    fullName: "쥐띠",
    hanja: "子",
    zhi: "자",
    emoji: "🐭",
    traits: "눈치가 빠르고 살림 감각이 좋아, 작은 것도 놓치지 않고 챙깁니다.",
    strengths: ["순발력", "정보 수집", "알뜰함"],
    caution: "계산이 앞서면 정이 없다는 말을 들을 수 있어요.",
    friends: ["용띠", "원숭이띠"],
    rival: "말띠",
  },
  {
    key: "ox",
    name: "소",
    fullName: "소띠",
    hanja: "丑",
    zhi: "축",
    emoji: "🐮",
    traits: "느려 보여도 끝까지 해내는 힘이 있어, 맡은 일을 조용히 완성합니다.",
    strengths: ["우직함", "인내", "신뢰"],
    caution: "고집이 세져 한 번 꺾이면 말을 듣지 않을 수 있어요.",
    friends: ["뱀띠", "닭띠"],
    rival: "양띠",
  },
  {
    key: "tiger",
    name: "호랑이",
    fullName: "호랑이띠",
    hanja: "寅",
    zhi: "인",
    emoji: "🐯",
    traits: "기세가 좋고 앞장서는 걸 좋아해, 시작하는 순간의 힘이 남다릅니다.",
    strengths: ["추진력", "용기", "리더십"],
    caution: "앞뒤 안 가리고 나서면 주변에 상처를 남길 수 있어요.",
    friends: ["말띠", "개띠"],
    rival: "원숭이띠",
  },
  {
    key: "rabbit",
    name: "토끼",
    fullName: "토끼띠",
    hanja: "卯",
    zhi: "묘",
    emoji: "🐰",
    traits: "분위기를 잘 읽고 사람을 편안하게 만드는 감각이 있어요.",
    strengths: ["섬세함", "친화력", "미적 감각"],
    caution: "눈치를 보다 하고 싶은 말을 삼키기 쉬워요.",
    friends: ["돼지띠", "양띠"],
    rival: "닭띠",
  },
  {
    key: "dragon",
    name: "용",
    fullName: "용띠",
    hanja: "辰",
    zhi: "진",
    emoji: "🐲",
    traits: "판이 커지고, 남들이 엄두 못 내는 일을 기획합니다.",
    strengths: ["기획력", "카리스마", "스케일"],
    caution: "기대가 크다 보니 사소한 것에 실망하기 쉬워요.",
    friends: ["쥐띠", "원숭이띠"],
    rival: "개띠",
  },
  {
    key: "snake",
    name: "뱀",
    fullName: "뱀띠",
    hanja: "巳",
    zhi: "사",
    emoji: "🐍",
    traits: "생각이 깊고 말을 아껴서, 결정적인 순간에 정확히 말합니다.",
    strengths: ["통찰", "집중", "절제"],
    caution: "속을 너무 감추면 오해를 살 수 있어요.",
    friends: ["소띠", "닭띠"],
    rival: "돼지띠",
  },
  {
    key: "horse",
    name: "말",
    fullName: "말띠",
    hanja: "午",
    zhi: "오",
    emoji: "🐴",
    traits: "몸과 마음이 빠르게 움직여, 떠오른 아이디어를 바로 실행합니다.",
    strengths: ["속도", "활동량", "표현력"],
    caution: "급하게 결론을 내면 일이 두 번 돌아가요.",
    friends: ["호랑이띠", "개띠"],
    rival: "쥐띠",
  },
  {
    key: "sheep",
    name: "양",
    fullName: "양띠",
    hanja: "未",
    zhi: "미",
    emoji: "🐑",
    traits: "정이 많고 온도를 맞춰 주는 데 능해, 모임에 꼭 필요한 사람입니다.",
    strengths: ["배려", "감수성", "협력"],
    caution: "거절을 못 해 마음이 지치기 쉬워요.",
    friends: ["토끼띠", "돼지띠"],
    rival: "소띠",
  },
  {
    key: "monkey",
    name: "원숭이",
    fullName: "원숭이띠",
    hanja: "申",
    zhi: "신",
    emoji: "🐵",
    traits: "요령이 좋고 배우는 속도가 빨라, 새 환경에도 금방 적응합니다.",
    strengths: ["재치", "응용력", "유연함"],
    caution: "쉽게 재미를 찾다 보니 한 가지가 안 깊어질 수 있어요.",
    friends: ["쥐띠", "용띠"],
    rival: "호랑이띠",
  },
  {
    key: "rooster",
    name: "닭",
    fullName: "닭띠",
    hanja: "酉",
    zhi: "유",
    emoji: "🐔",
    traits: "부지런하고 기준이 분명해, 일의 완성도가 높습니다.",
    strengths: ["정확함", "성실", "디테일"],
    caution: "잔소리처럼 들릴 수 있어 말투를 한 번 접어야 해요.",
    friends: ["소띠", "뱀띠"],
    rival: "토끼띠",
  },
  {
    key: "dog",
    name: "개",
    fullName: "개띠",
    hanja: "戌",
    zhi: "술",
    emoji: "🐶",
    traits: "의리가 있고 사람을 끝까지 챙기는 편이라 신뢰를 얻습니다.",
    strengths: ["의리", "책임감", "직감"],
    caution: "서운한 걸 오래 기억해서 관계가 무거워질 수 있어요.",
    friends: ["호랑이띠", "말띠"],
    rival: "용띠",
  },
  {
    key: "pig",
    name: "돼지",
    fullName: "돼지띠",
    hanja: "亥",
    zhi: "해",
    emoji: "🐷",
    traits: "복을 부르는 그릇이 넓어, 먹고 나누는 자리에서 운이 트입니다.",
    strengths: ["포용력", "복", "낙천성"],
    caution: "괜한 걱정을 사서 하거나 지출이 새기 쉬워요.",
    friends: ["토끼띠", "양띠"],
    rival: "뱀띠",
  },
];

/** 1900~2026년 사이 그 띠에 해당하는 해 (최근 것부터) */
function yearsOf(name: string): number[] {
  const index = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"].indexOf(name);
  const years: number[] = [];
  for (let year = 2026; year >= 1936; year -= 1) {
    if (((year - 4) % 12 + 12) % 12 === index) years.push(year);
  }
  return years;
}

export const ZODIAC: ZodiacAnimal[] = RAW.map((animal) => ({
  ...animal,
  birthYears: yearsOf(animal.name),
}));

export function zodiacOf(key: string): ZodiacAnimal | undefined {
  return ZODIAC.find((animal) => animal.key === key);
}

/* ────────────────────────── 날짜·일진 ────────────────────────── */

import { seoulToday, type SeoulDate } from "@/lib/seoul-date";

export { seoulToday };
export type { SeoulDate };

export interface DayGanja {
  gan: string;
  zhi: string;
  ganja: string;
  hanja: string;
}

/** 그날의 일진(일주) — 엔진으로 해당 날짜의 일주를 계산합니다. */
export function dayGanjaOf(date: SeoulDate): DayGanja {
  const result = computeSaju({
    gender: "n",
    calendar: "solar",
    leap: false,
    year: date.year,
    month: date.month,
    day: date.day,
    timeIndex: -1,
  });
  return {
    gan: result.dayGan,
    zhi: result.dayZhi,
    ganja: `${result.dayGan}${result.dayZhi}`,
    hanja: `${result.dayGanHanja}${result.dayZhiHanja}`,
  };
}

/* ────────────────────────── 관계 ────────────────────────── */

const YUKHAP: Record<string, string> = {
  자: "축", 축: "자", 인: "해", 해: "인", 묘: "술", 술: "묘",
  진: "유", 유: "진", 사: "신", 신: "사", 오: "미", 미: "오",
};
const CHUNG: Record<string, string> = {
  자: "오", 오: "자", 축: "미", 미: "축", 인: "신", 신: "인",
  묘: "유", 유: "묘", 진: "술", 술: "진", 사: "해", 해: "사",
};
const WONJIN: Record<string, string> = {
  자: "미", 미: "자", 축: "오", 오: "축", 인: "유", 유: "인",
  묘: "신", 신: "묘", 진: "해", 해: "진", 사: "술", 술: "사",
};
const SAMHAP = [
  ["신", "자", "진"],
  ["해", "묘", "미"],
  ["인", "오", "술"],
  ["사", "유", "축"],
];

export type RelationType = "same" | "yukhap" | "samhap" | "chung" | "wonjin" | "none";

/** 관계 이름을 점수 화면에서 풀어 쓰기 위한 짧은 설명 */
export const RELATION_NOTE: Record<RelationType, string> = {
  same: "오늘 일진의 지지와 내 띠의 지지가 같습니다. 같은 기운이 두 번 겹쳐 힘이 세지는 날이에요.",
  yukhap: "육합(六合) — 서로 끌어당기는 짝이 만났습니다. 사람과 일이 자연스럽게 이어지는 날이에요.",
  samhap: "삼합(三合) — 세 지지가 힘을 모으는 관계입니다. 여럿이 함께할 때 성과가 커지는 날이에요.",
  chung: "충(沖) — 정면으로 부딪히는 관계입니다. 급하게 밀기보다 한 박자 쉬어 가는 편이 좋아요.",
  wonjin: "원진(怨嗔) — 서운함이 쌓이기 쉬운 관계입니다. 말을 한 번 더 곱씹어 보세요.",
  none: "특별한 합도 충도 없는 담백한 관계입니다. 평소의 리듬을 지키면 안정적이에요.",
};

function relationOf(a: string, b: string): { type: RelationType; score: number; label: string } {
  if (a === b) return { type: "same", score: 6, label: "같은 기운이 겹치는 날" };
  if (YUKHAP[a] === b) return { type: "yukhap", score: 14, label: "육합(六合)이 들어오는 날" };
  if (CHUNG[a] === b) return { type: "chung", score: -11, label: "충(沖)이 부딪히는 날" };
  if (WONJIN[a] === b) return { type: "wonjin", score: -7, label: "원진(怨嗔)이 스치는 날" };
  if (SAMHAP.some((group) => group.includes(a) && group.includes(b)))
    return { type: "samhap", score: 10, label: "삼합(三合)으로 힘이 모이는 날" };
  return { type: "none", score: 0, label: "특별한 합·충 없이 담백한 날" };
}

/* ────────────────────────── 운세 계산 ────────────────────────── */

export type ZodiacTone = BandTone;

export interface ZodiacPart {
  score: number;
  text: string;
}

export interface ZodiacScoreBasis {
  /** 기본 점수 */
  base: number;
  /** 오늘 일진과 이 띠의 관계로 더해지거나 빠지는 점수 */
  relationPoints: number;
  /** 같은 날에도 띠마다 다르게 잡히는 편차 (-6~+6) */
  dailyDelta: number;
  /** 조정 전 합계 */
  raw: number;
  /** 표시 범위(28~97)에 걸려 조정됐는지 */
  adjusted: boolean;
  min: number;
  max: number;
}

export interface ZodiacFortune {
  animal: ZodiacAnimal;
  date: SeoulDate;
  day: DayGanja;
  relationLabel: string;
  relationType: RelationType;
  score: number;
  scoreBasis: ZodiacScoreBasis;
  tone: ZodiacTone;
  bandLabel: string;
  headline: string;
  summary: string;
  money: ZodiacPart;
  love: ZodiacPart;
  work: ZodiacPart;
  health: ZodiacPart;
  lucky: {
    color: { name: string; hex: string };
    number: number;
    hour: string;
    place: string;
  };
  doThis: string;
  avoidThis: string;
}

function hash(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) {
    value = (value * 31 + text.charCodeAt(index)) % 1000003;
  }
  return value;
}

function pick<T>(list: T[], seed: number): T {
  return list[seed % list.length];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

const COLORS = [
  { name: "먹빛 남색", hex: "#1B2A4A" },
  { name: "달빛 금색", hex: "#D9B96A" },
  { name: "살구빛", hex: "#EFB98F" },
  { name: "솔잎 초록", hex: "#4F7A5C" },
  { name: "흰 쌀빛", hex: "#F2E9D8" },
  { name: "자주빛", hex: "#7A4468" },
  { name: "하늘 청색", hex: "#7EA6C4" },
  { name: "은회색", hex: "#B9BEC7" },
];

const HOURS = ["자시(23~01시)", "축시(01~03시)", "인시(03~05시)", "묘시(05~07시)", "진시(07~09시)", "사시(09~11시)", "오시(11~13시)", "미시(13~15시)", "신시(15~17시)", "유시(17~19시)", "술시(19~21시)", "해시(21~23시)"];
const PLACES = ["집과 가까운 곳", "물이 보이는 곳", "조용한 카페", "사람 많은 거리", "해가 잘 드는 창가", "오래된 골목", "서점", "공원 산책로"];

const MONEY: Record<ZodiacTone, string[]> = {
  up: [
    "미뤄 둔 돈이 들어올 수 있어요. 정산·환급·더치페이를 오늘 확인해 보세요.",
    "작은 지출을 줄인 만큼 그대로 남는 날이에요. 자동결제 목록을 한 번 훑어보세요.",
    "부수입 아이디어가 떠오르면 바로 메모하세요. 오늘 적은 생각이 다음 달 현금이 됩니다.",
  ],
  mid: [
    "들어오는 만큼 나가는 날이에요. 큰 결제는 하루만 미뤄도 판단이 달라져요.",
    "재물은 잔잔해요. 오늘은 벌기보다 새는 곳을 막는 쪽이 이득입니다.",
    "누군가에게 사는 커피 한 잔이 다음 기회가 돼요. 다만 과한 지출은 금물.",
  ],
  down: [
    "충동구매가 특히 위험한 날이에요. 장바구니에 담아 두고 하루 뒤에 보세요.",
    "돈 얘기로 감정이 상할 수 있어요. 금액을 정할 때는 말보다 문자로.",
    "예상 밖의 지출이 생기기 쉬우니 작은 비상금을 남겨 두세요.",
  ],
};

const LOVE: Record<ZodiacTone, string[]> = {
  up: [
    "먼저 연락한 쪽이 오늘의 주인공이에요. 짧은 안부 한 줄이면 충분합니다.",
    "말이 잘 통하는 날이에요. 미뤄 둔 고백이나 사과를 꺼내기 좋습니다.",
    "만남·소개 자리가 좋아요. 나갈 일이 있다면 한 번 더 단장해 보세요.",
  ],
  mid: [
    "관계는 잔잔해요. 굳이 확인하려 들지 않으면 편안한 하루가 됩니다.",
    "상대의 말을 한 번 더 듣는 게 좋아요. 오늘은 답보다 질문이 잘 먹힙니다.",
    "혼자만의 시간도 좋아요. 마음을 정리하면 다음 만남이 가벼워져요.",
  ],
  down: [
    "서운한 마음이 커지기 쉬운 날이에요. 그 말은 하루 묵혔다가 전하세요.",
    "연락이 늦거나 말투가 차갑게 느껴질 수 있어요. 단정하지 마세요.",
    "감정으로 결정하지 마세요. 오늘의 결론은 내일 다시 확인해 보세요.",
  ],
};

const WORK: Record<ZodiacTone, string[]> = {
  up: [
    "미뤄 둔 일을 시작하기 좋은 날이에요. 가장 하기 싫은 일부터 5분만 붙어 보세요.",
    "제안·보고가 잘 먹히는 날이에요. 오늘은 눈치보다 타이밍입니다.",
    "집중이 오래 가는 날이에요. 방해 알림을 잠시 꺼 두면 일이 두 배로 줄어요.",
  ],
  mid: [
    "새로 벌이기보다 정리하기 좋은 날이에요. 책상과 할 일 목록을 함께 치워 보세요.",
    "무난하게 흘러가요. 대신 확인 한 번을 더 하면 실수가 줄어듭니다.",
    "회의보다 혼자 하는 일이 잘 풀려요. 중요한 판단은 오전에 끝내 두세요.",
  ],
  down: [
    "말실수가 생기기 쉬워요. 보내기 전에 한 번 읽고 보내세요.",
    "일이 두 번 돌아갈 수 있어요. 약속 시간과 마감을 메모해 두세요.",
    "무리한 확장은 피하세요. 오늘은 지키는 게 이기는 날입니다.",
  ],
};

const HEALTH: Record<ZodiacTone, string[]> = {
  up: [
    "몸이 가벼운 날이에요. 20분만 걸어도 컨디션이 오래 갑니다.",
    "잠이 잘 오는 흐름이에요. 평소보다 30분 일찍 눕는 것만으로 충분합니다.",
    "물을 자주 마셔 주세요. 기운이 좋을수록 갈증을 놓치기 쉬워요.",
  ],
  mid: [
    "컨디션은 평소와 비슷해요. 자세와 눈의 피로만 조금 신경 써 주세요.",
    "소화가 더딜 수 있어요. 저녁은 가볍게, 늦은 야식은 피하세요.",
    "목과 어깨가 뭉치기 쉬워요. 한 시간에 한 번 스트레칭이 약입니다.",
  ],
  down: [
    "체력이 먼저 떨어지는 날이에요. 약속을 하나만 줄여도 하루가 편해집니다.",
    "찬 음식과 늦은 술은 피하세요. 오늘은 따뜻한 물이 최고의 개운법이에요.",
    "예민해지기 쉬워요. 잠을 충분히 자면 내일 흐름이 바뀝니다.",
  ],
};

const HEADLINE: Record<ZodiacTone, string[]> = {
  up: [
    "밀어붙이면 되는 날",
    "기다리던 답이 오는 날",
    "사람과 돈이 함께 움직여요",
    "한 걸음 앞서 나가도 좋아요",
  ],
  mid: [
    "정리하고 다지기 좋은 날",
    "잔잔하게 흘러가는 하루",
    "무리만 하지 않으면 괜찮아요",
    "오늘은 확인이 이득이에요",
  ],
  down: [
    "한 박자 쉬어 가는 날",
    "말을 아끼면 복이 와요",
    "큰 결정은 내일로",
    "지키는 게 이기는 날",
  ],
};

/**
 * 띠마다 다른 헤드라인.
 * 같은 날 같은 기운(예: 말띠·토끼띠)이라도 12띠 목록에서 문구가 겹치지 않도록
 * 띠별로 따로 씁니다. (띠별 상세 콘텐츠는 3단계에서 더 넓힙니다)
 */
const ANIMAL_HEADLINE: Record<string, Record<ZodiacTone, string[]>> = {
  rat: {
    up: ["정보가 돈이 되는 날", "쥐처럼 살금살금 기회를 잡아요"],
    mid: ["정리하고 계산하기 좋은 날", "작은 숫자부터 맞춰 보세요"],
    down: ["계산이 앞서면 마음이 상하는 날", "오늘은 세는 것보다 나누는 쪽"],
  },
  ox: {
    up: ["묵묵히 밀면 결실이 오는 날", "소처럼 한 걸음씩, 그래도 확실하게"],
    mid: ["천천히 다지면 흔들리지 않는 날", "익숙한 일을 한 번 더 점검해요"],
    down: ["고집을 반만 접으면 풀리는 날", "오늘은 내 길만 조용히 가세요"],
  },
  tiger: {
    up: ["앞장서면 판이 열리는 날", "호랑이 기세로 밀어붙여 보세요"],
    mid: ["속도를 반만 줄이면 편한 날", "큰일보다 작은 일부터 정리해요"],
    down: ["한 박자 쉬어야 이기는 날", "나서기보다 지켜보는 게 나아요"],
  },
  rabbit: {
    up: ["부드러운 말 한마디가 통하는 날", "토끼처럼 가볍게 뛰어도 좋아요"],
    mid: ["눈치보다 내 리듬이 중요한 날", "서두르지 않으면 탈이 없어요"],
    down: ["말을 삼키면 복이 되는 날", "오늘은 조용히 내 자리를 지켜요"],
  },
  dragon: {
    up: ["큰 그림이 그려지는 날", "용처럼 크게 그리고 시작하세요"],
    mid: ["벌이기보다 다스리기 좋은 날", "이미 있는 판을 넓혀 보세요"],
    down: ["기대를 낮추면 편한 날", "오늘은 판을 키우지 마세요"],
  },
  snake: {
    up: ["한 수 앞을 보는 날", "뱀처럼 조용히, 정확하게"],
    mid: ["말을 아끼면 이득인 날", "관찰이 답이 되는 하루예요"],
    down: ["속을 감추면 오해가 커지는 날", "한 마디만 더 꺼내 보세요"],
  },
  horse: {
    up: ["사람과 돈이 함께 달리는 날", "말처럼 달려도 넘어지지 않아요"],
    mid: ["확인 한 번이 아쉽지 않은 날", "속도를 조금만 낮춰 보세요"],
    down: ["급할수록 늦추는 게 좋은 날", "오늘은 달리지 않아도 괜찮아요"],
  },
  sheep: {
    up: ["정이 통하고 사람이 모이는 날", "양처럼 온기를 나누면 커져요"],
    mid: ["거절을 연습하기 좋은 날", "다 챙기지 않아도 괜찮아요"],
    down: ["거절 못 해 지치는 날", "오늘은 내 몫부터 챙기세요"],
  },
  monkey: {
    up: ["재치가 기회를 부르는 날", "원숭이처럼 유연하게 판을 바꿔요"],
    mid: ["재미보다 마무리가 먼저인 날", "하던 일 하나만 끝내세요"],
    down: ["얕은 재미에 시간이 새는 날", "오늘은 하나에만 집중해요"],
  },
  rooster: {
    up: ["마무리가 빛나는 날", "닭처럼 일찍 움직이면 이득이에요"],
    mid: ["확인하고 넘기면 탈이 없는 날", "디테일 하나만 더 봐요"],
    down: ["잔소리가 되기 쉬운 날", "한 번 더 부드럽게 말해요"],
  },
  dog: {
    up: ["의리가 값을 하는 날", "개처럼 끝까지 챙기면 신뢰가 쌓여요"],
    mid: ["서운함을 가볍게 넘기는 날", "오래 묵힌 마음을 내려놓아요"],
    down: ["오래 기억하면 무거워지는 날", "오늘은 한 번만 참아 보세요"],
  },
  pig: {
    up: ["복이 들어오는 날", "돼지처럼 넉넉하게 나누면 더 와요"],
    mid: ["지출을 살피면 넉넉한 날", "먹고 나누는 자리에서 운이 트여요"],
    down: ["걱정이 앞서는 날", "먹는 것으로 달래지 말고 쉬어요"],
  },
};

function headlineOf(animal: ZodiacAnimal, tone: ZodiacTone, seed: number): string {
  const own = ANIMAL_HEADLINE[animal.key]?.[tone];
  if (own && own.length) return pick(own, seed >> 4);
  return pick(HEADLINE[tone], seed);
}

const DO: Record<ZodiacTone, string[]> = {
  up: ["먼저 연락하기", "미뤄 둔 신청 하나 끝내기", "고마운 사람에게 한마디", "지출 내역 확인하기"],
  mid: ["책상 위 하나 치우기", "내일 할 일 세 줄 적기", "물 1.5L 마시기", "안 쓰는 구독 해지하기"],
  down: ["일찍 자기", "큰 결제 미루기", "말 한 번 곱씹기", "따뜻한 물 마시기"],
};

const AVOID: Record<ZodiacTone, string[]> = {
  up: ["과한 자신감", "약속 시간 늦기", "한 번에 여러 일 벌이기", "충동 지출"],
  mid: ["새벽까지 미루는 결정", "남과 비교하기", "무리한 약속 추가", "늦은 야식"],
  down: ["감정적인 연락", "큰 금액 결제", "무리한 운동", "뒷말"],
};

function toneOf(score: number): ZodiacTone {
  if (score >= 70) return "up";
  if (score >= 55) return "mid";
  return "down";
}

function bandLabel(score: number): string {
  if (score >= 85) return "아주 좋은 날";
  if (score >= 70) return "좋은 날";
  if (score >= 55) return "무난한 날";
  return "조심스러운 날";
}

/** 받침 유무에 따라 조사를 고릅니다 (연락→은, 결제→는). */
export function josaEun(word: string): string {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (!Number.isFinite(code) || code < 0xac00 || code > 0xd7a3) return "는";
  return (code - 0xac00) % 28 !== 0 ? "은" : "는";
}

/** 띠 하나의 오늘 운세 */
export function zodiacFortune(animal: ZodiacAnimal, date: SeoulDate): ZodiacFortune {
  const day = dayGanjaOf(date);
  const relation = relationOf(animal.zhi, day.zhi);
  const seed = hash(`${date.key}:${animal.key}:${day.ganja}`);

  const base = 58;
  const relationPoints = relation.score * 2;
  const dailyDelta = (seed % 13) - 6;
  const raw = base + relationPoints + dailyDelta;
  const score = clamp(raw, 28, 97);
  const tone = toneOf(score);

  const moneyScore = clamp(score + ((seed >> 2) % 15) - 7, 25, 98);
  const loveScore = clamp(score + ((seed >> 4) % 15) - 7, 25, 98);
  const workScore = clamp(score + ((seed >> 6) % 15) - 7, 25, 98);
  const healthScore = clamp(score + ((seed >> 8) % 15) - 7, 25, 98);

  const summary = `${animal.fullName}의 오늘은 ${relation.label}입니다. ${
    relation.type === "chung" || relation.type === "wonjin"
      ? "흐름이 거슬리는 만큼 급하게 밀기보다 한 번 쉬어 가는 편이 좋아요."
      : relation.type === "yukhap" || relation.type === "samhap"
        ? "사람과 일이 자연스럽게 이어지는 흐름이라, 먼저 손 내미는 쪽이 이득이에요."
        : "특별히 부딪히는 기운은 없어서, 평소 하던 리듬을 지키면 안정적입니다."
  } 오늘 일진은 ${day.ganja}(${day.hanja})일이에요.`;

  return {
    animal,
    date,
    day,
    relationLabel: relation.label,
    relationType: relation.type,
    score,
    scoreBasis: {
      base,
      relationPoints,
      dailyDelta,
      raw,
      adjusted: raw !== score,
      min: 28,
      max: 97,
    },
    tone,
    bandLabel: bandLabel(score),
    headline: headlineOf(animal, tone, seed),
    summary,
    money: { score: moneyScore, text: pick(MONEY[toneOf(moneyScore)], seed >> 1) },
    love: { score: loveScore, text: pick(LOVE[toneOf(loveScore)], seed >> 3) },
    work: { score: workScore, text: pick(WORK[toneOf(workScore)], seed >> 5) },
    health: { score: healthScore, text: pick(HEALTH[toneOf(healthScore)], seed >> 7) },
    lucky: {
      color: pick(COLORS, seed >> 1),
      number: (seed % 9) + 1,
      hour: pick(HOURS, seed >> 2),
      place: pick(PLACES, seed >> 3),
    },
    doThis: pick(DO[tone], seed),
    avoidThis: pick(AVOID[tone], seed >> 4),
  };
}

/** 오늘 12띠 전체 (점수 높은 순) */
export function todaysZodiac(date = seoulToday()): ZodiacFortune[] {
  return ZODIAC.map((animal) => zodiacFortune(animal, date)).sort((a, b) => b.score - a.score);
}
