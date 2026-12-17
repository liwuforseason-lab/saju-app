"use client";

import { useState, type ReactNode } from "react";

/** 사주 용어를 쉽게 풀어 주는 사전 — 결과 화면의 말풍선(툴팁)에 씁니다. */
export const SAJU_TERMS: Record<string, string> = {
  사주팔자: "태어난 해·달·날·시를 각각 두 글자(천간+지지)로 적은 여덟 글자예요.",
  천간: "하늘의 기운을 나타내는 10글자(갑을병정무기경신임계)예요.",
  지지: "땅의 기운을 나타내는 12글자(자축인묘진사오미신유술해)이고, 동물 띠와 연결돼요.",
  일간: "태어난 날의 천간 한 글자. 사주에서 '나 자신'을 뜻해요.",
  일주: "태어난 날의 두 글자(천간+지지). 나와 배우자 자리를 함께 봐요.",
  년주: "태어난 해의 두 글자. 어린 시절·집안·사회와의 관계를 봐요.",
  월주: "태어난 달의 두 글자. 부모·직장·성장 환경을 봐요.",
  시주: "태어난 시의 두 글자. 자녀·말년·숨은 재능을 봐요. 시간을 모르면 이 두 글자를 빼고 6글자로 풀어요.",
  오행: "목·화·토·금·수 다섯 기운이에요. 사주 안에서 어느 기운이 많은지 적은지를 봐요.",
  십성: "일간(나)과 다른 글자의 관계를 열 가지 이름(비견·식신·정재 등)으로 나눈 것이에요.",
  신강: "내 기운이 단단한 편. 밖으로 쓰는 일(표현·나눔)에서 운이 열려요.",
  신약: "주변의 도움과 환경이 힘이 되는 편. 사람과 시스템을 활용하면 편해져요.",
  중화: "어느 쪽으로도 치우치지 않은 균형 잡힌 상태예요.",
  세운: "그 해의 기운(연운). 한 해 동안의 흐름을 봐요.",
  대운: "10년 단위로 바뀌는 큰 흐름이에요.",
  절기: "입춘·경칩처럼 계절이 바뀌는 지점. 사주의 달·해 경계가 여기서 갈려요.",
  입춘: "2월 초의 절기로, 사주에서는 이날부터 새해가 시작돼요.",
  일진: "오늘의 간지. 내 사주와 오늘 기운이 어떻게 만나는지로 오늘 운세를 봐요.",
  육합: "서로 끌어당기는 짝. 사람 사이의 인연이 잘 이어지는 관계예요.",
  충: "정면으로 부딪히는 관계. 자극이 되지만 감정 기복을 조심해야 해요.",
  도화: "매력·인연의 힘을 더하는 기운이에요.",
  윤달: "음력에서 한 달을 더 넣은 달이에요. 같은 달이 두 번 있는 해에 생겨요.",
};

interface Props {
  /** 사전에 있는 용어 이름 (없으면 children 글자로 찾습니다) */
  term?: string;
  children?: ReactNode;
}

/**
 * 어려운 사주 용어 옆에 쉬운 설명을 붙입니다.
 * 데스크톱은 마우스를 올리면(title), 모바일은 눌러서 말풍선을 봅니다.
 */
export default function Term({ term, children }: Props) {
  const key = term ?? (typeof children === "string" ? children : "");
  const info = SAJU_TERMS[key];
  const [open, setOpen] = useState(false);

  if (!info) return <>{children ?? term}</>;

  return (
    <span className="term">
      <button
        type="button"
        className="term__word"
        aria-expanded={open}
        title={info}
        onClick={() => setOpen((prev) => !prev)}
      >
        {children ?? term}
        <span className="term__mark" aria-hidden="true">
          ?
        </span>
      </button>
      {open ? (
        <span className="term__bubble" role="status">
          {info}
        </span>
      ) : null}
    </span>
  );
}
