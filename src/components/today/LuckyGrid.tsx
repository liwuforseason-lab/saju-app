"use client";

import type { TodayFortune } from "@/lib/saju/types";

interface Props {
  lucky: TodayFortune["lucky"];
}

/**
 * 행운 정보 6종 — 색·숫자·시간(1차) + 방향·음식·아이템(2차).
 * 같은 사주·같은 날짜에서는 항상 같은 값이 나옵니다.
 */
export default function LuckyGrid({ lucky }: Props) {
  return (
    <section className="td-lucky" aria-label="행운 정보 6종">
      <h3 className="td-lucky__title">오늘의 행운 6종</h3>
      <div className="td-lucky__grid">
        <div className="td-lucky__cell">
          <i style={{ background: lucky.color.hex }} aria-hidden="true" />
          <b>{lucky.color.name}</b>
          <small>행운의 색</small>
        </div>
        <div className="td-lucky__cell">
          <b className="td-lucky__big">{lucky.number}</b>
          <small>행운의 숫자</small>
        </div>
        <div className="td-lucky__cell">
          <b>{lucky.hour}</b>
          <small>행운의 시간</small>
        </div>
        <div className="td-lucky__cell">
          <b>{lucky.direction ?? "—"}</b>
          <small>행운의 방향</small>
        </div>
        <div className="td-lucky__cell td-lucky__cell--span2">
          <b>{lucky.food ?? "—"}</b>
          <small>행운의 음식</small>
        </div>
        <div className="td-lucky__cell td-lucky__cell--wide">
          <b>
            {lucky.item ? `${lucky.item.emoji} ${lucky.item.name}` : "—"}
          </b>
          <small>행운의 아이템</small>
        </div>
      </div>
      <p className="td-lucky__note">
        행운 정보는 사주에서 본 기운을 오늘 날짜에 맞춰 고른 값이에요. 물건을 사지 않아도 점수와 해설은
        달라지지 않아요.
      </p>
    </section>
  );
}
