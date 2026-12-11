import type { ScoreBreakdown } from "@/lib/saju/types";

interface Props {
  breakdown?: ScoreBreakdown;
  /** 접힌 상태의 요약 문구 */
  title?: string;
  /** 점수 이름 (예: "재물운 78점") */
  label?: string;
}

/**
 * 점수 산식의 요소별 근거.
 * "67점"만 던지지 않고 어떤 요소가 몇 점을 더하고 뺐는지 그대로 보여 줍니다.
 * (지시서 v2 2-3 — 점수 산식의 구성 요소와 가중치 공개)
 */
export default function ScoreBasis({ breakdown, title, label }: Props) {
  if (!breakdown) return null;

  return (
    <details className="score-basis">
      <summary>
        {title ?? "점수 근거 보기"}
        {label ? <span className="score-basis__label"> {label}</span> : null}
      </summary>
      <ul className="score-basis__list">
        {breakdown.items.map((item) => (
          <li key={item.label}>
            <span className="score-basis__points" data-sign={item.points >= 0 ? "plus" : "minus"}>
              {item.points > 0 ? "+" : ""}
              {item.points}
            </span>
            <span className="score-basis__name">{item.label}</span>
            {item.detail ? <small>{item.detail}</small> : null}
          </li>
        ))}
      </ul>
      <p className="score-basis__formula">
        산식 {breakdown.formula} · {breakdown.min}~{breakdown.max}점 범위
      </p>
    </details>
  );
}
