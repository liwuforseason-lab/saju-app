"use client";

import type { DailyField } from "@/lib/saju/types";
import ScoreBasis from "@/components/saju/result/ScoreBasis";

interface Props {
  fields: DailyField[];
}

/**
 * 6대 분야별 운세 — 점수만 나열하지 않고
 * 해설 · 좋은 흐름 · 주의할 부분 · 실생활 조언 · 점수 근거를 함께 보여 줍니다.
 */
export default function FieldFortune({ fields }: Props) {
  return (
    <section className="card td-fields" id="td-fields">
      <div className="card__head">
        <h2>6대 분야별 운세</h2>
        <span className="card__sub">오늘의 기운을 분야로 나눠 봤어요</span>
      </div>

      <ul className="td-field-list">
        {fields.map((field) => (
          <li className={`td-field td-field--${field.band.tone}`} key={field.key}>
            <div className="td-field__head">
              <span className="td-field__emoji" aria-hidden="true">
                {field.emoji}
              </span>
              <b>{field.label}</b>
              <span className="td-field__band">{field.band.label}</span>
              <span className="td-field__score">
                {field.score}
                <small>점</small>
              </span>
            </div>

            <div className="td-field__bar" aria-hidden="true">
              <i style={{ width: `${field.score}%` }} />
            </div>

            <p className="td-field__summary">{field.summary}</p>

            <dl className="td-field__rows">
              <div className="td-field__row td-field__row--good">
                <dt>좋은 흐름</dt>
                <dd>{field.good}</dd>
              </div>
              <div className="td-field__row td-field__row--caution">
                <dt>주의할 부분</dt>
                <dd>{field.caution}</dd>
              </div>
              <div className="td-field__row td-field__row--advice">
                <dt>오늘의 조언</dt>
                <dd>{field.advice}</dd>
              </div>
            </dl>

            <ScoreBasis breakdown={field.breakdown} label={`${field.label} ${field.score}점`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
