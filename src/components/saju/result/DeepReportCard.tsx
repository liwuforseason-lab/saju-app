"use client";

import { useMemo } from "react";
import Link from "next/link";
import { buildSajuReport } from "@/lib/reports";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

/** 사주 결과 하단의 '심화 사주 해설' — 회원가입 없이 그대로 열람 */
export default function DeepReportCard({ engine, result }: Props) {
  const doc = useMemo(() => buildSajuReport(engine, result), [engine, result]);

  return (
    <article className="deep-card reveal">
      <div className="deep-card__head">
        <span className="deep-card__badge">전체 해설 · 무료</span>
        <h3>{doc.title}</h3>
        <p className="deep-card__sub">{doc.subtitle}</p>
      </div>

      <p className="deep-card__headline">{doc.headline}</p>
      <div className="report-chips">
        {doc.chips.map((chip) => (
          <div className="report-chip" key={chip.label}>
            <span>{chip.label}</span>
            <b>{chip.value}</b>
          </div>
        ))}
      </div>

      {doc.previewParagraphs.map((paragraph, index) => (
        <p className="body" key={index}>
          {paragraph}
        </p>
      ))}

      <div className="deep-card__full">
        {doc.sections.map((section) => (
          <section className="report-block" key={section.heading}>
            <h3>{section.heading}</h3>
            {section.paragraphs
              .filter((paragraph) => paragraph.trim().length > 0)
              .map((paragraph, index) => (
                <p key={index}>{paragraph.replace(/\*\*/g, "")}</p>
              ))}
            {section.bullets && section.bullets.length ? (
              <ul>
                {section.bullets
                  .filter((bullet) => bullet.trim().length > 0)
                  .map((bullet, index) => (
                    <li key={index}>{bullet.replace(/\*\*/g, "")}</li>
                  ))}
              </ul>
            ) : null}
          </section>
        ))}
        <p className="report-closing">{doc.closing}</p>
        <Link className="btn btn--soft btn--full" href="/my" prefetch={false}>
          보관함에서 다시 보기
        </Link>
      </div>
    </article>
  );
}
