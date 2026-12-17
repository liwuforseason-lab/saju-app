"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import { useMySaju } from "@/components/auth/useMySaju";
import BirthFields, { EMPTY_BIRTH, type BirthValue } from "@/components/board/BirthFields";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import InputPrivacyNote from "@/components/site/InputPrivacyNote";
import ShareMenu from "@/components/share/ShareMenu";
import { PRODUCTS, dayKey, reportPath } from "@/lib/products";
import { seoulToday } from "@/lib/seoul-date";
import { validateBirth } from "@/lib/birth-validation";
import { isBirthComplete, readSajuInput, saveSajuInput } from "@/lib/browser-session";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

const BAND_TIP: Record<string, string[]> = {
  up: [
    "먼저 연락하고 먼저 제안하세요. 오늘은 그쪽이 이깁니다.",
    "미뤄 둔 결정을 오늘 정하면 다음 주가 편해져요.",
    "작게 베푼 것이 크게 돌아오는 날이에요.",
  ],
  mid: [
    "새로 시작하기보다 정리하고 다지면 좋은 날이에요.",
    "욕심을 반만 내려놓으면 하루가 부드러워져요.",
    "약속 시간 10분 먼저 도착해 보세요. 흐름이 달라져요.",
  ],
  down: [
    "말을 한 번만 더 곱씹고 내보내세요.",
    "큰 결제와 큰 결정은 내일로 미루는 게 좋아요.",
    "몸이 먼저 신호를 보내요. 일찍 쉬는 게 최고의 개운법이에요.",
  ],
};

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

export default function TodayScreen() {
  const [engine, setEngine] = useState<SajuEngine | null>(null);
  const [name, setName] = useState("");
  const [birth, setBirth] = useState<BirthValue>(EMPTY_BIRTH);
  const [result, setResult] = useState<SajuResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  // 로그인한 계정에 저장된 내 사주·이 탭에서 마지막으로 넣은 생년월일로 생년월일을 미리 채워 둡니다.
  const { saju: mySaju, loading: mySajuLoading } = useMySaju();
  const prefilled = useRef(false);
  const [filledFrom, setFilledFrom] = useState<"saved" | "recent" | null>(null);

  useEffect(() => {
    if (prefilled.current) return;
    const shared = readSajuInput();
    if (shared && isBirthComplete(shared)) {
      prefilled.current = true;
      setName(shared.name);
      setBirth({
        gender: shared.gender,
        calendar: shared.calendar,
        leap: shared.leap,
        year: shared.year,
        month: shared.month,
        day: shared.day,
        timeIndex: shared.timeIndex,
      });
      setFilledFrom("recent");
      return;
    }
    if (mySajuLoading) return;
    prefilled.current = true;
    if (!mySaju) return;
    setName(mySaju.name);
    setBirth({
      gender: mySaju.gender,
      calendar: mySaju.calendar,
      leap: mySaju.leap,
      year: mySaju.year,
      month: mySaju.month,
      day: mySaju.day,
      timeIndex: mySaju.timeIndex,
    });
    setFilledFrom("saved");
  }, [mySaju, mySajuLoading]);

  useEffect(() => {
    void import("@/lib/saju").then((module) => setEngine(module.Saju));
  }, []);

  const draw = useCallback(async () => {
    if (!engine) return;
    const invalid = validateBirth({
      calendar: birth.calendar,
      leap: birth.calendar === "lunar" ? birth.leap : false,
      year: birth.year,
      month: birth.month,
      day: birth.day,
    });
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const computed = engine.computeSaju({
        name: name.trim(),
        gender: birth.gender,
        calendar: birth.calendar,
        leap: birth.calendar === "lunar" ? birth.leap : false,
        year: birth.year,
        month: birth.month,
        day: birth.day,
        timeIndex: birth.timeIndex,
      });
      if (!computed.today) throw new Error("오늘의 일진을 계산하지 못했어요.");
      setResult(computed);
      // 다른 사주 화면(/saju·/board·/report)도 같은 생년월일을 이어서 씁니다.
      saveSajuInput({ name, ...birth });

      const key = `saju-today:${dayKey()}:${birth.year}${pad2(birth.month)}${pad2(birth.day)}`;
      try {
        const seen = window.localStorage.getItem(key);
        setNote(seen ? "오늘 이미 뽑은 운세예요. 하루에 한 번, 다음 날 새 운세가 와요." : null);
        window.localStorage.setItem(key, "1");
      } catch {
        setNote(null);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "생년월일을 다시 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }, [birth, engine, name]);

  const today = result?.today ?? null;
  const tips = today ? BAND_TIP[today.band.tone] ?? BAND_TIP.mid : [];
  const tip = tips[(result?.solar.day ?? 1) % tips.length];
  const todayLabel = seoulToday();

  return (
    <>
      <main className="app app--wide">
        <SiteHeader back title="오늘의 운세" />

        <section className="page-hero">
          <p className="page-hero__kicker">
            {todayLabel.label} {todayLabel.weekday}
          </p>
          <h1>
            오늘 하루, <em>기운이 어디로 흐를까요?</em>
          </h1>
          <p>생년월일을 넣으면 일진과의 관계로 오늘의 흐름을 짚어 드려요. 무료예요.</p>
        </section>

        {!result ? (
          <section className="card">
            <div className="field field--tight">
              <label className="field__label" htmlFor="today-name">
                이름 (선택)
              </label>
              <input
                className="input"
                id="today-name"
                type="text"
                maxLength={12}
                placeholder="예: 지우"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <BirthFields
              value={birth}
              onChange={(patch) => setBirth((prev) => ({ ...prev, ...patch }))}
              idPrefix="today"
            />
            <InputPrivacyNote />
            {filledFrom ? (
              <p className="hint hint--saved">
                {filledFrom === "recent"
                  ? "이 탭에서 최근에 넣은 생년월일로 채워 뒀어요. 그대로 눌러도 되고, 다른 사람 사주를 볼 땐 고쳐서 눌러 주세요."
                  : "저장된 내 사주로 채워 뒀어요. 그대로 눌러도 되고, 다른 사람 사주를 볼 땐 고쳐서 눌러 주세요."}
              </p>
            ) : null}
            {error ? (
              <p className="form__error" role="alert">
                {error}
              </p>
            ) : null}
            <button
              className="btn btn--primary btn--full"
              type="button"
              onClick={() => void draw()}
              disabled={busy || !engine}
            >
              {busy ? "계산 중…" : "오늘의 운세 보기 (무료)"}
              <span className="btn__arrow">→</span>
            </button>
          </section>
        ) : (
          <>
            <section className={`today-card today-card--${today?.band.tone ?? "mid"}`}>
              <div className="today-card__score">
                <strong>{today?.score}</strong>
                <span>점</span>
                <em>{today?.band.label}</em>
              </div>
              <p className="today-card__ganja">
                오늘의 일진 {today?.ganja}({today?.ganjaHanja}) · {today?.sipsin}
              </p>
              <p className="today-card__text">
                {today?.text} {today?.zhiText}
              </p>
              <div className="today-card__lucky">
                <div>
                  <i style={{ background: today?.lucky.color.hex }} aria-hidden="true" />
                  <b>{today?.lucky.color.name}</b>
                  <small>행운의 색</small>
                </div>
                <div>
                  <b>{today?.lucky.number}</b>
                  <small>행운의 숫자</small>
                </div>
                <div>
                  <b>{today?.lucky.hour}</b>
                  <small>좋은 시간</small>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card__head">
                <h2>오늘의 한마디</h2>
                <span className="card__sub">{result.input.name || "나"}에게</span>
              </div>
              <p className="today-tip">💡 {tip}</p>
              {note ? <p className="hint">{note}</p> : null}
              <ShareMenu
                title={`오늘의 운세 ${today?.score ?? ""}점 — 달서당`}
                description={`오늘의 일진 ${today?.ganja ?? ""} · ${today?.band.label ?? ""}. 달서당에서 내 오늘 운세를 확인해 보세요.`}
                getUrl={() => `${window.location.origin}/today`}
                buttonTitle="내 오늘 운세 보기"
                summaryText={`오늘의 운세 ${today?.score ?? ""}점 (${today?.band.label ?? ""})\n오늘의 일진 ${today?.ganja ?? ""} · ${today?.sipsin ?? ""}\n행운의 색 ${today?.lucky.color.name ?? ""} · 숫자 ${today?.lucky.number ?? ""}\n\n달서당에서 무료로 봤어요 🌙`}
                image={
                  result && engine
                    ? {
                        dayGanja: result.pillars.day.gan + result.pillars.day.zhi,
                        dayHanja: result.dayGanHanja + result.dayZhiHanja,
                        strongest: result.ohaeng.strongest,
                        weakest: result.ohaeng.weakest,
                        todayScore: today?.score ?? null,
                        todayLabel: today?.band.label ?? "",
                        todayGanja: today?.ganja ?? "",
                      }
                    : null
                }
              />
              <div className="report-actions" style={{ marginTop: 12 }}>
                <button
                  className="btn btn--soft btn--sm"
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setNote(null);
                  }}
                >
                  다시 입력하기
                </button>
                <Link className="btn btn--soft btn--sm" href="/saju?start=run" prefetch={false}>
                  내 사주 전체 보기
                </Link>
              </div>
            </section>

            <AdSlot variant="top" />

            <section className="home-menu">
              <div className="sec-head">
                <p className="sec-head__kicker">오늘 기운이 좋다면</p>
                <h2>이어서 볼 만한 풀이</h2>
              </div>
              <div className="menu-grid">
                {PRODUCTS.filter((item) =>
                  ["saju", "yeonwoon", "dawoon", "zodiac"].includes(item.type),
                ).map((item) => (
                  <Link
                    className={`menu-card menu-card--${item.accent}`}
                    href={reportPath(item.type)}
                    key={item.type}
                    prefetch={false}
                  >
                    <span className="menu-card__hanja" aria-hidden="true">
                      {item.hanja}
                    </span>
                    <span className="menu-card__emoji" aria-hidden="true">
                      {item.emoji}
                    </span>
                    <b>{item.title}</b>
                    <small>{item.tagline}</small>
                    <span className="menu-card__free">무료</span>
                  </Link>
                ))}
              </div>
            </section>

            <AdSlot variant="bottom" />
          </>
        )}

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
