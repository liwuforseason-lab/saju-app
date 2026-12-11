"use client";

import { useMemo } from "react";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";
import { buildFirstReading, READING_SOURCES } from "@/lib/saju-reading";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

/**
 * 결과 첫 화면 요약 — 근거 기반 기본 풀이.
 * ① 나를 설명하는 한 줄 ② 그렇게 읽은 계산 근거 2~3개 ③ 일상에서 생각해 볼 점 하나.
 * 유료 AI 없이 계산값만 인용합니다 (지시서 v2 2-2).
 */
export default function FirstReadingCard({ engine, result }: Props) {
  const withoutTime = useMemo(() => {
    if (!result.hasTime) return null;
    try {
      return engine.computeSaju({
        name: result.input.name,
        gender: result.input.gender,
        calendar: result.input.calendar,
        leap: result.input.leap,
        year: result.solar.year,
        month: result.solar.month,
        day: result.solar.day,
        timeIndex: -1,
      });
    } catch {
      return null;
    }
  }, [engine, result]);

  const reading = useMemo(
    () => buildFirstReading(engine, result, withoutTime),
    [engine, result, withoutTime],
  );

  return (
    <article className="card card--reading reveal" id="first-reading">
      <div className="card__head">
        <h3>
          내 사주 한 줄 요약 <span className="card__small">요약</span>
        </h3>
        <span className="card__sub">계산값으로 읽은 근거</span>
      </div>

      <p className="reading-headline">{reading.headline}</p>
      <p className="reading-lead">{reading.lead}</p>

      <ol className="reading-evidence">
        {reading.evidence.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            <span className="reading-evidence__num" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <span className="reading-evidence__label">{item.label}</span>
              <b className="reading-evidence__value">{item.value}</b>
              <p>{item.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="reading-consider">
        <b>일상에서 생각해 볼 점</b>
        <p>{reading.consider}</p>
      </div>

      <div className="reading-time">
        <b>{reading.timeNote.title}</b>
        <p>{reading.timeNote.text}</p>
      </div>

      <details className="score-basis reading-source">
        <summary>해석 기준과 출처 보기</summary>
        <ul>
          {READING_SOURCES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>
    </article>
  );
}
