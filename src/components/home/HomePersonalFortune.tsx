"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSajuProfiles } from "@/components/auth/useSajuProfiles";
import { saveSajuInput } from "@/lib/browser-session";
import { profileToForm, setActiveProfileId, tagLabel } from "@/lib/saju-profiles";
import { seoulToday } from "@/lib/seoul-date";

interface Summary {
  score: number;
  band: string;
  tone: "up" | "mid" | "down";
  ganja: string;
  headline: string;
  action: string | null;
  avoid: string | null;
  luckyColor: string;
  luckyNumber: number;
  sipsin: string;
}

/**
 * 홈 상단의 '오늘의 내 운세' 요약.
 * 본인 사주가 저장돼 있을 때만 개인화해 보여 주고, 없으면 기존 시작 흐름을 해치지 않는
 * 한 줄 안내만 남깁니다.
 */
export default function HomePersonalFortune() {
  const router = useRouter();
  const { personal, profiles, loading } = useSajuProfiles();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);
  const today = seoulToday();

  useEffect(() => {
    if (!personal) {
      setSummary(null);
      return;
    }
    let alive = true;
    setFailed(false);
    void import("@/lib/saju")
      .then(({ Saju }) => {
        const form = profileToForm(personal);
        const result = Saju.computeSaju({
          name: form.name.trim(),
          gender: form.gender,
          calendar: form.calendar,
          leap: form.calendar === "lunar" ? form.leap : false,
          year: form.year,
          month: form.month,
          day: form.day,
          timeIndex: form.timeIndex,
        });
        if (!alive) return;
        if (!result.today) {
          setFailed(true);
          return;
        }
        const todayFortune = result.today;
        setSummary({
          score: todayFortune.score,
          band: todayFortune.band.label,
          tone: todayFortune.band.tone,
          ganja: todayFortune.ganja,
          headline: todayFortune.summary?.headline ?? todayFortune.text,
          action: todayFortune.summary?.good?.[0] ?? null,
          avoid: todayFortune.summary?.avoid?.[0] ?? null,
          luckyColor: todayFortune.lucky.color.name,
          luckyNumber: todayFortune.lucky.number,
          sipsin: todayFortune.sipsin,
        });
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [personal]);

  const open = (href: string) => {
    if (!personal) return;
    setActiveProfileId(personal.id);
    saveSajuInput(profileToForm(personal));
    router.push(href);
  };

  // 저장한 사람이 아예 없으면: 방해하지 않는 한 줄 안내
  if (!loading && !personal) {
    return (
      <section className="personal-hint" aria-label="내 사주 저장 안내">
        <span className="personal-hint__emoji" aria-hidden="true">
          🌙
        </span>
        <p>
          내 사주를 저장해 두면 <b>여기에 오늘의 운세</b>가 매일 떠요.{" "}
          <Link href="/profiles" prefetch={false}>
            무료로 저장하기 →
          </Link>
        </p>
      </section>
    );
  }

  // 읽는 중이거나 계산 중: 자리만 잡아 두어 화면이 덜컥하지 않게
  if (loading || (personal && !summary && !failed)) {
    return (
      <section className="personal-card personal-card--loading" aria-busy="true">
        <p className="personal-card__loading">
          {today.label} {today.weekday} · 오늘의 내 운세를 여는 중이에요…
        </p>
      </section>
    );
  }

  if (!personal) return null;

  if (failed || !summary) {
    return (
      <section className="personal-hint" aria-label="오늘의 내 운세">
        <span className="personal-hint__emoji" aria-hidden="true">
          🌙
        </span>
        <p>
          {personal.name || tagLabel(personal.relation)} 님의 오늘 운세를 불러오지 못했어요.{" "}
          <button className="link" type="button" onClick={() => open("/today?run=1")}>
            오늘의 운세에서 보기 →
          </button>
        </p>
      </section>
    );
  }

  return (
    <section className={`personal-card personal-card--${summary.tone}`} aria-label="오늘의 내 운세">
      <div className="personal-card__top">
        <p className="personal-card__who">
          <span aria-hidden="true">🌙</span>
          <b>{personal.name || "나"}</b>
          <span className="personal-card__tag">{tagLabel(personal.relation)}</span>
        </p>
        <p className="personal-card__date">
          {today.label} {today.weekday} · 일진 {summary.ganja} · {summary.sipsin}
        </p>
      </div>

      <div className="personal-card__score">
        <strong>{summary.score}</strong>
        <span className="personal-card__band">{summary.band}</span>
      </div>

      <p className="personal-card__headline">{summary.headline}</p>

      <div className="personal-card__picks">
        {summary.action ? (
          <span>
            <b>추천 행동</b> {summary.action}
          </span>
        ) : null}
        {summary.avoid ? (
          <span>
            <b>조심</b> {summary.avoid}
          </span>
        ) : null}
        <span>
          <b>행운</b> {summary.luckyColor} · {summary.luckyNumber}
        </span>
      </div>

      <div className="personal-card__actions">
        <button className="btn btn--primary btn--sm" type="button" onClick={() => open("/today?run=1")}>
          오늘 자세히 보기 <span className="btn__arrow">→</span>
        </button>
        <button className="btn btn--ghost btn--sm" type="button" onClick={() => open("/saju?start=run")}>
          내 사주 전체
        </button>
        {profiles.length > 1 ? (
          <Link className="link personal-card__more" href="/profiles" prefetch={false}>
            다른 사람 사주
          </Link>
        ) : (
          <Link className="link personal-card__more" href="/settings" prefetch={false}>
            ⏰ 매일 알림
          </Link>
        )}
      </div>
    </section>
  );
}
