"use client";

import { addDays, inRange, longLabel, sameYmd, type Ymd } from "@/lib/saju/day-range";

interface Props {
  date: Ymd;
  today: Ymd;
  onSelect: (date: Ymd) => void;
}

/**
 * [ 어제 ] [ 오늘 ] [ 내일 ] 이동 버튼.
 * 지금 보고 있는 날짜에 해당하는 버튼이 강조되고, 누르면 그 날짜로 다시 계산합니다.
 */
export default function DateSwitch({ date, today, onSelect }: Props) {
  const items: { key: string; label: string; target: Ymd; arrow: string }[] = [
    { key: "prev", label: "어제", target: addDays(today, -1), arrow: "‹" },
    { key: "today", label: "오늘", target: today, arrow: "" },
    { key: "next", label: "내일", target: addDays(today, 1), arrow: "›" },
  ];

  return (
    <section className="td-switch" aria-label="날짜 이동">
      <div className="td-switch__row" role="group" aria-label="어제 오늘 내일">
        {items.map((item) => {
          const active = sameYmd(date, item.target);
          const enabled = inRange(item.target);
          return (
            <button
              key={item.key}
              type="button"
              className={`td-switch__btn${active ? " is-active" : ""}`}
              onClick={() => onSelect(item.target)}
              disabled={!enabled}
              aria-pressed={active}
            >
              {item.arrow && item.key === "prev" ? <span aria-hidden="true">{item.arrow} </span> : null}
              {item.label}
              {item.arrow && item.key === "next" ? <span aria-hidden="true"> {item.arrow}</span> : null}
            </button>
          );
        })}
      </div>
      <p className="td-switch__label">
        <b>{longLabel(date)}</b>
        {sameYmd(date, today) ? <span className="td-switch__badge">오늘</span> : null}
      </p>
    </section>
  );
}
