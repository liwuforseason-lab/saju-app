"use client";

import Link from "next/link";
import type { SajuResult } from "@/lib/saju/types";
import LuckyGrid from "@/components/today/LuckyGrid";
import ScoreBasis from "./ScoreBasis";

export default function TodayCard({ result }: { result: SajuResult }) {
  const today = result.today;
  const summary = today?.summary;

  return (
    <>
      {today ? (
        <>
          <div className="today">
            <div className="today__score">
              <strong>{today.score}</strong>
              <span>점</span>
              <em>{today.band.label}</em>
            </div>
            <div className="today__body">
              <p className="today__ganja">
                오늘의 일진 {today.ganja}({today.ganjaHanja}) · {today.sipsin}
              </p>
              <p>
                {today.text} {today.summary ? null : today.zhiText}
              </p>
            </div>
          </div>

          {summary ? (
            <>
              <p className="today-callout">{summary.headline}</p>
              <p className="body today-flow">{summary.flow}</p>
              <div className="today-do">
                <div className="today-do__col today-do__col--good">
                  <b>
                    <span aria-hidden="true">✅</span> 하면 좋은 일
                  </b>
                  <ul>
                    {summary.good.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="today-do__col today-do__col--avoid">
                  <b>
                    <span aria-hidden="true">⚠️</span> 주의할 일
                  </b>
                  <ul>
                    {summary.avoid.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : null}

          <ScoreBasis breakdown={today.breakdown} label={`오늘 ${today.score}점`} />

          {today.fields && today.fields.length > 0 ? (
            <ul className="today-fields">
              {today.fields.map((field) => (
                <li className={`today-fields__row today-fields__row--${field.band.tone}`} key={field.key}>
                  <div className="today-fields__head">
                    <span aria-hidden="true">{field.emoji}</span>
                    <b>{field.label}</b>
                    <em>{field.score}점</em>
                  </div>
                  <p>{field.summary}</p>
                </li>
              ))}
            </ul>
          ) : null}

          <LuckyGrid lucky={today.lucky} />

          <p className="hint today-more">
            어제·내일 운세와 이번 주·이번 달 운세는{" "}
            <Link href="/today" prefetch={false}>
              오늘의 운세
            </Link>
            에서 날짜를 골라 볼 수 있어요.
          </p>
        </>
      ) : (
        <p className="body">
          오늘의 일진을 계산하지 못했어요. 잠시 후 다시 확인해 주세요.
        </p>
      )}
    </>
  );
}
