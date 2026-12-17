"use client";

import type { SajuResult } from "@/lib/saju/types";
import ScoreBasis from "./ScoreBasis";

export default function YearsCard({ result }: { result: SajuResult }) {
  return (
    <>
      <div className="year-list">
        {result.years.map((year) => (
          <div className="year" key={year.year}>
            <div className="year__top">
              <span className="year__num">{year.year}</span>
              <span className="year__ganja">
                {year.ganjaHanja} · {year.animal}의 해 · {year.sipsin}
              </span>
              <span className="year__score">
                {year.score}점 {year.band.label}
              </span>
            </div>
            <p>{year.text}</p>
            <div className="year__zhi">일지와의 관계: {year.zhiNote}</div>
            <ScoreBasis
              breakdown={year.breakdown}
              label={`${year.year}년 ${year.score}점`}
            />
          </div>
        ))}
      </div>
    </>
  );
}
