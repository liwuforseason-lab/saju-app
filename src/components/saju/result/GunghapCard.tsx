"use client";

import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { YEAR_MIN } from "@/lib/form";
import { seoulToday } from "@/lib/seoul-date";
import { daysInSolarMonth, validateBirth } from "@/lib/birth-validation";
import type { Compatibility, SajuEngine, SajuResult } from "@/lib/saju/types";
import ScoreBasis from "./ScoreBasis";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

export default function GunghapCard({ engine, result }: Props) {
  const { show } = useToast();
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(0);
  const [outcome, setOutcome] = useState<{
    compatibility: Compatibility;
    partner: SajuResult;
  } | null>(null);

  const years = useMemo(() => {
    const lastYear = seoulToday().year;
    const list: number[] = [];
    for (let y = lastYear; y >= YEAR_MIN; y -= 1) list.push(y);
    return list;
  }, []);

  const maxDay = year && month ? daysInSolarMonth(year, month) : 31;

  const run = () => {
    const invalid = validateBirth({ calendar: "solar", leap: false, year, month, day });
    if (invalid) {
      show(invalid);
      return;
    }
    try {
      const partner = engine.computeSaju({
        name: "",
        gender: "n",
        calendar: "solar",
        leap: false,
        year,
        month,
        day,
        timeIndex: -1,
      });
      setOutcome({ compatibility: engine.compatibility(result, partner), partner });
    } catch (error) {
      show(
        error instanceof Error
          ? error.message
          : "궁합을 계산하지 못했어요. 생년월일을 확인해 주세요.",
      );
    }
  };

  const me = result.input.name || "나";

  return (
    <article className="card reveal" id="gunghapCard">
      <div className="card__head">
        <h3>
          궁합 보기 <span className="card__small">宮合</span>
        </h3>
        <span className="card__sub">상대의 기운과 맞춰보기</span>
      </div>
      <p className="body">
        상대방의 생년월일을 넣으면 두 사람의 일간·일지가 어떻게 만나는지
        풀어드려요.
      </p>

      <div className="date-row date-row--compact">
        <div className="select-wrap">
          <select
            className="select"
            aria-label="상대 태어난 해"
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          >
            <option value={0}>연도</option>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <span className="select-suffix">년</span>
        </div>
        <div className="select-wrap">
          <select
            className="select"
            aria-label="상대 태어난 달"
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
          >
            <option value={0}>월</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <span className="select-suffix">월</span>
        </div>
        <div className="select-wrap">
          <select
            className="select"
            aria-label="상대 태어난 날"
            value={day}
            disabled={!year || !month}
            onChange={(event) => setDay(Number(event.target.value))}
          >
            <option value={0}>일</option>
            {Array.from({ length: maxDay }, (_, i) => i + 1).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <span className="select-suffix">일</span>
        </div>
      </div>

      <button className="btn btn--soft btn--full" type="button" onClick={run}>
        궁합 보기
      </button>

      {outcome ? (
        (() => {
          const compat = outcome.compatibility;
          const items = compat.breakdown?.items ?? [];
          const plus = items.filter(
            (item) => item.points > 0 && item.label !== "기본" && item.label !== "점수 범위 조정",
          );
          const minus = items.filter(
            (item) => item.points < 0 && item.label !== "점수 범위 조정",
          );

          return (
            <div className="gunghap-result">
              <div className="gunghap-score">
                <span className="gunghap-score__num">{compat.score}</span>
                <div>
                  <div className="gunghap-score__label">
                    {compat.label}{" "}
                    <span className="gunghap-score__tag">종합 점수 평가</span>
                  </div>
                  <div className="gunghap-score__sub">
                    {me} {result.dayGan}({result.dayGanHanja}) · 상대{" "}
                    {outcome.partner.dayGan}({outcome.partner.dayGanHanja})
                  </div>
                </div>
              </div>

              {compat.labelBasis ? (
                <p className="gunghap-basis-line">{compat.labelBasis}</p>
              ) : null}

              <div className="gunghap-fit">
                <div className="gunghap-fit__col">
                  <b>잘 맞는 요소</b>
                  {plus.length ? (
                    <ul>
                      {plus.map((item) => (
                        <li key={item.label}>
                          <strong>{item.label}</strong> +{item.points}
                          {item.detail ? <small>{item.detail}</small> : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>점수를 더해 주는 요소는 많지 않아요.</p>
                  )}
                </div>
                <div className="gunghap-fit__col">
                  <b>차이가 나는 요소</b>
                  {minus.length ? (
                    <ul>
                      {minus.map((item) => (
                        <li key={item.label}>
                          <strong>{item.label}</strong> {item.points}
                          {item.detail ? <small>{item.detail}</small> : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>크게 어긋나는 요소는 없어요.</p>
                  )}
                </div>
              </div>

              <p>
                <strong className="gunghap-item-label">일간 평가 · {compat.ganLabel}</strong>{" "}
                — {compat.ganText}
              </p>
              <p>
                <strong className="gunghap-item-label">일지 평가 · {compat.zhiTypeKo}</strong>{" "}
                — {compat.zhiText}
              </p>
              <p>
                <strong className="gunghap-item-label">오행 보완</strong> — {compat.complementText}
              </p>

              <ScoreBasis
                breakdown={compat.breakdown}
                title="궁합 점수 산식 보기"
                label={`궁합 ${compat.score}점`}
              />

              <ul>
                {compat.advice.map((advice) => (
                  <li key={advice}>{advice}</li>
                ))}
              </ul>
            </div>
          );
        })()
      ) : null}
    </article>
  );
}
