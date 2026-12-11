/**
 * 결과 첫 화면의 '근거 기반 기본 풀이'.
 *
 * 유료 AI(OpenAI·Anthropic 등)나 외부 검색 API를 부르지 않습니다.
 * 만세력 엔진이 계산한 값(일간·오행·십성·신강·시주·점수)을 그대로 인용해
 * 규칙으로 문장을 만듭니다. 같은 입력이면 항상 같은 문장이 나옵니다.
 *
 * 지시서 v2 2-2(결과 첫 화면: 한 줄 + 근거 2~3개 + 생각해 볼 점 하나)와
 * 2-2의 시간 차이 안내를 담당합니다.
 */
import type { Element, SajuEngine, SajuResult } from "@/lib/saju/types";

export interface ReadingEvidence {
  /** 근거의 종류 — 일간 / 오행 / 십성 / 시주 */
  label: string;
  /** 실제 계산값 (예: "정(丁)화 · 촉불") */
  value: string;
  /** 그 값을 어떻게 읽었는지 */
  text: string;
}

export interface FirstReading {
  headline: string;
  lead: string;
  evidence: ReadingEvidence[];
  consider: string;
  timeNote: { title: string; text: string };
}

/** 해석 기준·출처 — 결과 화면에서 그대로 보여 줍니다. */
export const READING_SOURCES = [
  "기준: 자평명리(子平命理)의 일반 이론 — 일간 중심 해석, 오행 상생·상극, 십성(비겁·식상·재성·관성·인성), 신강·신약, 지지의 육합·삼합·충·원진.",
  "자료: 명리학 일반 이론을 달서당이 직접 정리해 규칙으로 옮긴 것입니다. 유료 해석 자료나 외부 AI(OpenAI·Anthropic 등), 외부 검색 API를 호출하지 않고 계산값과 규칙만으로 문장을 만듭니다.",
  "계산: lunar-javascript 1.7.8(절기·60갑자) + 한국천문연구원(KARI) 음양력. 채택 기준은 결과의 ‘계산 기준’ 카드와 안내 페이지에 적어 두었습니다.",
];

const HABIT: Record<Element, string> = {
  목: "아침 산책이나 새로 시작하는 작은 일 하나",
  화: "햇볕 15분, 좋아하는 마음을 한 번 표현하기",
  토: "정해진 시간에 세 끼, 책상 위 정리",
  금: "하루 5분 정리정돈, 미뤄둔 결정 하나 끝내기",
  수: "물 한 컵 더 마시기, 밤 산책, 10분 일찍 잠들기",
};

const STRENGTH_LEAD: Record<SajuResult["strength"], string> = {
  신강: "내 힘으로 밀고 나가는 편",
  중화: "어떤 환경에도 무리 없이 적응하는 편",
  신약: "사람과 환경의 도움을 받아 크는 편",
};

/** 받침 유무로 '을/를'을 고릅니다. */
function josaEul(word: string): string {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (!Number.isFinite(code) || code < 0xac00 || code > 0xd7a3) return "를";
  return (code - 0xac00) % 28 ? "을" : "를";
}

/** 받침 유무로 '로/으로'를 고릅니다 (ㄹ 받침은 '로'). */
function josaRo(word: string): string {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (!Number.isFinite(code) || code < 0xac00 || code > 0xd7a3) return "로";
  const jong = (code - 0xac00) % 28;
  return jong === 0 || jong === 8 ? "로" : "으로";
}

function pct(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

function ohaengCountsText(engine: SajuEngine, result: SajuResult): string {
  return engine.ELEMS.map((element) => `${element} ${result.ohaeng.counts[element]}`).join(" · ");
}

function sipsinText(result: SajuResult): string {
  const groups = ["비겁", "식상", "재성", "관성", "인성"] as const;
  return groups
    .map((group) => `${group} ${result.groupCounts[group] ?? 0}`)
    .filter((text) => !text.endsWith(" 0"))
    .join(" · ");
}

/** 두 결과에서 실제로 달라진 값만 모읍니다. */
function timeDiffText(
  engine: SajuEngine,
  withTime: SajuResult,
  withoutTime: SajuResult,
): string {
  const parts: string[] = [];

  const hour = withTime.pillars.hour;
  if (hour) {
    parts.push(
      `시주 ${hour.gan}${hour.zhi}(${hour.ganHanja}${hour.zhiHanja}) 두 글자가 더해지고`,
    );
  }

  const changed = engine.ELEMS.filter(
    (element) => withTime.ohaeng.counts[element] !== withoutTime.ohaeng.counts[element],
  ).map(
    (element) =>
      `${element} ${withoutTime.ohaeng.counts[element]}개→${withTime.ohaeng.counts[element]}개`,
  );
  if (changed.length) {
    parts.push(`오행이 ${changed.join(", ")}로 바뀌며`);
  }

  if (withTime.strength !== withoutTime.strength) {
    parts.push(
      `신강도가 ${withoutTime.strength}(${pct(withoutTime.strengthRatio * 100)})에서 ` +
        `${withTime.strength}(${pct(withTime.strengthRatio * 100)})${josaRo(withTime.strength)} 달라져요`,
    );
  } else {
    parts.push(
      `신강도는 양쪽 모두 ${withTime.strength}(${pct(withTime.strengthRatio * 100)})${josaRo(withTime.strength)} 같아요`,
    );
  }

  const scoreParts: string[] = [];
  const pairs: [string, number, number][] = [
    ["재물", withoutTime.fortune.money.score, withTime.fortune.money.score],
    ["연애", withoutTime.fortune.love.score, withTime.fortune.love.score],
    ["직업", withoutTime.fortune.work.score, withTime.fortune.work.score],
  ];
  pairs.forEach(([label, without, withTimeScore]) => {
    if (without !== withTimeScore) scoreParts.push(`${label} ${without}→${withTimeScore}점`);
  });

  const scoreText = scoreParts.length
    ? ` 재물·연애·직업 운도 ${scoreParts.join(", ")}으로 달라집니다.`
    : " 재물·연애·직업 운 점수는 이 시간대에서는 달라지지 않아요.";

  return (
    "같은 생일이라도 시간을 넣으면 이렇게 달라져요. " +
    parts.join(", ") +
    "." +
    scoreText +
    " 시간을 모른 채 볼 때는 시주가 담당하는 말년·자녀·숨은 재능을 비워 두고 나머지 근거로 읽습니다."
  );
}

/**
 * 결과 첫 화면용 기본 풀이를 만듭니다.
 * @param withoutTime 같은 생일에서 출생시간만 뺀 결과(시간을 넣은 경우에만 전달)
 */
export function buildFirstReading(
  engine: SajuEngine,
  result: SajuResult,
  withoutTime?: SajuResult | null,
): FirstReading {
  const ilgan = result.ilgan;
  const dayElem = result.pillars.day.ganElem;
  const strongest = result.ohaeng.strongest;
  const strongestCount = result.ohaeng.counts[strongest];
  const weakest = result.ohaeng.weakest;
  const missing = result.ohaeng.missing;
  const ratio = Math.round(result.strengthRatio * 100);

  const headline = `${ilgan.oneLine} · 기운은 ${result.strength}(${ratio}%)`;

  const lead =
    `일간 ${result.dayGan}(${result.dayGanHanja})${dayElem}의 사주로, 여덟 글자 가운데 ` +
    `${strongest}(${engine.ELEM_INFO[strongest].hanja}) 기운이 ${strongestCount}개로 가장 많고 ` +
    `기운의 균형은 ${result.strength}(${ratio}%) — ${STRENGTH_LEAD[result.strength]}이에요.`;

  const evidence: ReadingEvidence[] = [];

  evidence.push({
    label: "일간",
    value: `${result.dayGan}(${result.dayGanHanja})${dayElem} · ${ilgan.title}`,
    text: `일주 ${result.dayGan}${result.dayZhi}의 천간입니다. ${ilgan.desc.split(". ")[0]}.`,
  });

  evidence.push({
    label: "오행",
    value: ohaengCountsText(engine, result),
    text:
      `${strongest} 기운이 가장 강하고(${pct(result.ohaeng.percent[strongest])}), ` +
      (missing.length
        ? `${missing.join("·")} 기운은 글자에 없어요.`
        : `${weakest} 기운이 가장 약해요(${result.ohaeng.counts[weakest]}개).`),
  });

  const hourPillar = result.pillars.hour;
  if (result.hasTime && hourPillar) {
    evidence.push({
      label: "시주",
      value: `${hourPillar.gan}${hourPillar.zhi}(${hourPillar.ganHanja}${hourPillar.zhiHanja}) · ${hourPillar.ganSipsin}`,
      text:
        `${hourPillar.ganElem}·${hourPillar.zhiElem} 기운이 말년·자녀 자리에 들어와요. ` +
        `이 두 글자 때문에 오행 비율과 기운의 강약이 지금처럼 계산됐습니다.`,
    });
  } else {
    evidence.push({
      label: "십성",
      value: sipsinText(result) || "십성 분포 없음",
      text:
        `일간 ${result.dayGan}을 기준으로 본 힘의 배분이에요. ` +
        `가장 많은 기운이 성격과 일하는 방식에 먼저 드러납니다.`,
    });
  }

  const consider = missing.length
    ? `지금은 ${strongest} 기운(${strongestCount}개)이 앞서고 ${missing.join("·")} 기운이 비어 있어요. ` +
      `${engine.ELEM_INFO[missing[0]].excess} ` +
      `그래서 ${missing.join("·")} 기운을 채우는 ${HABIT[missing[0]]}${josaEul(HABIT[missing[0]])} 일주일에 두 번쯤 해 보세요.`
    : `지금은 ${strongest} 기운(${strongestCount}개)이 앞서고 ${weakest} 기운이 가장 약해요. ` +
      `${engine.ELEM_INFO[strongest].excess} ` +
      `그래서 ${weakest} 기운을 채우는 ${HABIT[weakest]}${josaEul(HABIT[weakest])} 일주일에 두 번쯤 해 보세요.`;

  const timeNote =
    result.hasTime && withoutTime
      ? {
          title: "출생시간을 넣었을 때 달라진 부분",
          text: timeDiffText(engine, result, withoutTime),
        }
      : {
          title: "출생시간을 몰라 비워 둔 부분",
          text:
            "시주를 뺀 6글자로 읽었어요. 일간과 성격, 오행의 큰 흐름, 재물·일·관계의 결, 올해 흐름과 띠는 읽을 수 있지만, 시주가 담당하는 말년·자녀·숨은 재능은 단정하지 않았어요. " +
            "시간을 넣으면 시주 두 글자와 오행 비율, 신강도, 재물·연애·직업 점수가 함께 달라집니다.",
        };

  return { headline, lead, evidence, consider, timeNote };
}
