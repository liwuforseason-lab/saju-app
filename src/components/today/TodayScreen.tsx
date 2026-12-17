"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import { useMySaju } from "@/components/auth/useMySaju";
import BirthFields, { EMPTY_BIRTH, type BirthValue } from "@/components/board/BirthFields";
import ProfilePicker from "@/components/profiles/ProfilePicker";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import InputPrivacyNote from "@/components/site/InputPrivacyNote";
import ShareMenu from "@/components/share/ShareMenu";
import { PRODUCTS, dayKey, reportPath } from "@/lib/products";
import { seoulToday } from "@/lib/seoul-date";
import { validateBirth } from "@/lib/birth-validation";
import { isBirthComplete, readSajuInput, saveSajuInput } from "@/lib/browser-session";
import type { SajuProfile } from "@/lib/saju-profiles";
import {
  inRange,
  longLabel,
  monthDates,
  sameYmd,
  shortLabel,
  summarizeDays,
  todayYmd,
  weekDates,
  ymdKey,
  type Ymd,
} from "@/lib/saju/day-range";
import type {
  SajuEngine,
  SajuInput,
  SajuResult,
  SeriesSummary,
  TodayFortune,
} from "@/lib/saju/types";
import DateSwitch from "./DateSwitch";
import DayDetail from "./DayDetail";
import FieldFortune from "./FieldFortune";
import MonthCalendar from "./MonthCalendar";
import WeekFortune from "./WeekFortune";

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

const EMPTY_WEEK: SeriesSummary = {
  days: [],
  average: 0,
  best: null,
  worst: null,
  upCount: 0,
  midCount: 0,
  downCount: 0,
  text: "운세를 계산하는 중이에요.",
};

export default function TodayScreen() {
  const [engine, setEngine] = useState<SajuEngine | null>(null);
  const [name, setName] = useState("");
  const [birth, setBirth] = useState<BirthValue>(EMPTY_BIRTH);
  const [result, setResult] = useState<SajuResult | null>(null);
  const [natal, setNatal] = useState<SajuInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const today = useMemo(() => todayYmd(), []);
  const [selected, setSelected] = useState<Ymd>(today);
  const [month, setMonth] = useState<{ year: number; month: number }>({
    year: today.year,
    month: today.month,
  });
  const [week, setWeek] = useState<SeriesSummary>(EMPTY_WEEK);
  const [monthSummary, setMonthSummary] = useState<SeriesSummary>(EMPTY_WEEK);
  const [calDetail, setCalDetail] = useState<{ date: Ymd; fortune: TodayFortune } | null>(null);

  /** 같은 날짜를 다시 누를 때 만세력 계산을 되풀이하지 않도록 날짜별로 담아 둡니다. */
  const dayCache = useRef(new Map<string, TodayFortune>());
  const weekCache = useRef(new Map<string, SeriesSummary>());
  const monthCache = useRef(new Map<string, SeriesSummary>());

  // 로그인한 계정에 저장된 내 사주·이 탭에서 마지막으로 넣은 생년월일로 생년월일을 미리 채워 둡니다.
  const { saju: mySaju, loading: mySajuLoading } = useMySaju();
  const prefilled = useRef(false);
  const [filledFrom, setFilledFrom] = useState<"saved" | "recent" | null>(null);
  /** 홈·프로필에서 '이 사주로 바로 보기'로 들어왔는지 (?run=1) */
  const autoRunRef = useRef(false);
  const [pendingAutoRun, setPendingAutoRun] = useState<{ name: string; birth: BirthValue } | null>(
    null,
  );

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("run") === "1") {
        autoRunRef.current = true;
        window.history.replaceState(null, "", "/today");
      }
    } catch {
      /* 주소를 읽지 못해도 폼으로 시작합니다. */
    }
  }, []);

  useEffect(() => {
    if (prefilled.current) return;
    const shared = readSajuInput();
    if (shared && isBirthComplete(shared)) {
      prefilled.current = true;
      const nextBirth: BirthValue = {
        gender: shared.gender,
        calendar: shared.calendar,
        leap: shared.leap,
        year: shared.year,
        month: shared.month,
        day: shared.day,
        timeIndex: shared.timeIndex,
      };
      setName(shared.name);
      setBirth(nextBirth);
      setFilledFrom("recent");
      if (autoRunRef.current) {
        autoRunRef.current = false;
        setPendingAutoRun({ name: shared.name, birth: nextBirth });
      }
      return;
    }
    if (mySajuLoading) return;
    prefilled.current = true;
    if (!mySaju) return;
    const nextBirth: BirthValue = {
      gender: mySaju.gender,
      calendar: mySaju.calendar,
      leap: mySaju.leap,
      year: mySaju.year,
      month: mySaju.month,
      day: mySaju.day,
      timeIndex: mySaju.timeIndex,
    };
    setName(mySaju.name);
    setBirth(nextBirth);
    setFilledFrom("saved");
    if (autoRunRef.current) {
      autoRunRef.current = false;
      setPendingAutoRun({ name: mySaju.name, birth: nextBirth });
    }
  }, [mySaju, mySajuLoading]);

  useEffect(() => {
    void import("@/lib/saju").then((module) => setEngine(module.Saju));
  }, []);

  const draw = useCallback(
    async (override?: { name?: string; birth?: BirthValue }) => {
      if (!engine) return;
      const useName = override?.name ?? name;
      const useBirth = override?.birth ?? birth;
      const invalid = validateBirth({
        calendar: useBirth.calendar,
        leap: useBirth.calendar === "lunar" ? useBirth.leap : false,
        year: useBirth.year,
        month: useBirth.month,
        day: useBirth.day,
      });
      if (invalid) {
        setError(invalid);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const input: SajuInput = {
          name: useName.trim(),
          gender: useBirth.gender,
          calendar: useBirth.calendar,
          leap: useBirth.calendar === "lunar" ? useBirth.leap : false,
          year: useBirth.year,
          month: useBirth.month,
          day: useBirth.day,
          timeIndex: useBirth.timeIndex,
        };
        const computed = engine.computeSaju(input);
        if (!computed.today) throw new Error("오늘의 일진을 계산하지 못했어요.");

        dayCache.current.clear();
        weekCache.current.clear();
        monthCache.current.clear();
        setResult(computed);
        setNatal(input);
        const start = todayYmd();
        setSelected(start);
        setMonth({ year: start.year, month: start.month });
        setCalDetail(null);
        if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
        // 다른 사주 화면(/saju·/board·/report)도 같은 생년월일을 이어서 씁니다.
        saveSajuInput({ name: useName, ...useBirth });

        const key = `saju-today:${dayKey()}:${useBirth.year}${pad2(useBirth.month)}${pad2(useBirth.day)}`;
        try {
          const seen = window.localStorage.getItem(key);
          setNote(
            seen ? "오늘 이미 뽑은 운세예요. 같은 날 다시 봐도 결과는 같아요." : null,
          );
          window.localStorage.setItem(key, "1");
        } catch {
          setNote(null);
        }
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "생년월일을 다시 확인해 주세요.");
      } finally {
        setBusy(false);
      }
    },
    [birth, engine, name],
  );

  // 프로필에서 고른 사주·?run=1 로 들어온 사주로 바로 계산합니다.
  useEffect(() => {
    if (!pendingAutoRun || !engine) return;
    const pending = pendingAutoRun;
    setPendingAutoRun(null);
    void draw({ name: pending.name, birth: pending.birth });
  }, [pendingAutoRun, engine, draw]);

  const pickProfile = useCallback(
    (profile: SajuProfile) => {
      const nextBirth: BirthValue = {
        gender: profile.gender,
        calendar: profile.calendar,
        leap: profile.leap,
        year: profile.year,
        month: profile.month,
        day: profile.day,
        timeIndex: profile.timeIndex,
      };
      setName(profile.name);
      setBirth(nextBirth);
      void draw({ name: profile.name, birth: nextBirth });
    },
    [draw],
  );

  /** 날짜 하나의 운세 (캐시 사용) */
  const dayFortuneOf = useCallback(
    (date: Ymd): TodayFortune | null => {
      if (!engine || !natal) return null;
      const key = ymdKey(date);
      const cached = dayCache.current.get(key);
      if (cached) return cached;
      try {
        const fortune = engine.dayFortune(natal, date);
        dayCache.current.set(key, fortune);
        return fortune;
      } catch {
        return null;
      }
    },
    [engine, natal],
  );

  const fortune = useMemo(() => dayFortuneOf(selected), [dayFortuneOf, selected]);

  // 이번 주(선택한 날짜가 속한 주) 7일
  useEffect(() => {
    if (!engine || !natal) return;
    const dates = weekDates(selected).filter(inRange);
    const key = dates.map(ymdKey).join(",");
    const cached = weekCache.current.get(key);
    if (cached) {
      setWeek(cached);
      return;
    }
    try {
      const summary = summarizeDays(engine.daySeries(natal, dates), "week");
      weekCache.current.set(key, summary);
      setWeek(summary);
    } catch {
      setWeek(EMPTY_WEEK);
    }
  }, [engine, natal, selected]);

  // 이번 달(달력에서 고른 달) 1일~말일
  useEffect(() => {
    if (!engine || !natal) return;
    const key = `${month.year}-${month.month}`;
    const cached = monthCache.current.get(key);
    if (cached) {
      setMonthSummary(cached);
      return;
    }
    try {
      const summary = summarizeDays(engine.daySeries(natal, monthDates(month.year, month.month)), "month");
      monthCache.current.set(key, summary);
      setMonthSummary(summary);
    } catch {
      setMonthSummary(EMPTY_WEEK);
    }
  }, [engine, natal, month]);

  // 선택한 날짜가 다른 달로 넘어가면 달력도 그 달을 따라갑니다.
  useEffect(() => {
    setMonth((prev) =>
      prev.year === selected.year && prev.month === selected.month
        ? prev
        : { year: selected.year, month: selected.month },
    );
    setCalDetail(null);
  }, [selected]);

  const selectDate = useCallback((date: Ymd) => {
    if (!inRange(date)) return;
    setSelected(date);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const tapCalendarDay = useCallback(
    (date: Ymd) => {
      const day = dayFortuneOf(date);
      if (!day) return;
      setCalDetail({ date, fortune: day });
    },
    [dayFortuneOf],
  );

  const weekTitle = useMemo(() => {
    const thisWeek = weekDates(today).map(ymdKey);
    return thisWeek.includes(ymdKey(selected)) ? "이번 주 운세" : "이 주의 운세";
  }, [selected, today]);

  const weekRange = useMemo(() => {
    const days = week.days;
    if (days.length === 0) return "";
    const first = days[0];
    const last = days[days.length - 1];
    return `${shortLabel(first)} ~ ${shortLabel(last)}`;
  }, [week]);

  const todayLabel = seoulToday();

  return (
    <>
      <main className="app app--wide">
        <SiteHeader back title="오늘의 운세" />

        {!result ? (
          <section className="page-hero">
            <p className="page-hero__kicker">
              {todayLabel.label} {todayLabel.weekday}
            </p>
            <h1>
              오늘 하루, <em>기운이 어디로 흐를까요?</em>
            </h1>
            <p>
              생년월일을 넣으면 일진과의 관계로 하루의 흐름을 짚어 드려요. 어제·오늘·내일은 물론 이번
              주와 이번 달 운세까지 무료예요.
            </p>
          </section>
        ) : null}

        {!result ? (
          <section className="card">
            <ProfilePicker onPick={pickProfile} current={birth} compact />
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
            <DateSwitch date={selected} today={today} onSelect={selectDate} />

            <div id="td-today">
              {fortune ? (
                <DayDetail fortune={fortune} />
              ) : (
                <section className="card">
                  <p className="hint">
                    선택한 날짜의 운세를 계산하지 못했어요. 날짜를 다시 골라 주세요.
                  </p>
                </section>
              )}
            </div>

            {note && sameYmd(selected, today) ? <p className="hint td-note">{note}</p> : null}

            {fortune?.fields ? <FieldFortune fields={fortune.fields} /> : null}

            <WeekFortune
              summary={week}
              rangeLabel={weekRange}
              title={weekTitle}
              selected={selected}
              today={today}
              onSelect={selectDate}
            />

            <MonthCalendar
              year={month.year}
              month={month.month}
              summary={monthSummary}
              selected={selected}
              today={today}
              detail={calDetail}
              onDayTap={tapCalendarDay}
              onSelect={selectDate}
              onMonthChange={(delta) => {
                setCalDetail(null);
                setMonth((prev) => {
                  const index = prev.year * 12 + (prev.month - 1) + delta;
                  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
                });
              }}

            />

            <section className="card">
              <div className="card__head">
                <h2>이 운세, 친구에게도 보여 줄까요?</h2>
                <span className="card__sub">생년월일은 담기지 않아요</span>
              </div>
              <ShareMenu
                title={`${longLabel(selected)} 운세 ${fortune?.score ?? ""}점 — 달서당`}
                description={`${selected.month}월 ${selected.day}일 일진 ${fortune?.ganja ?? ""} · ${
                  fortune?.band.label ?? ""
                }. 달서당에서 날짜별 운세를 무료로 확인해 보세요.`}
                getUrl={() => `${window.location.origin}/today`}
                buttonTitle="내 오늘 운세 보기"
                summaryText={
                  `${longLabel(selected)} 운세 ${fortune?.score ?? ""}점 (${fortune?.band.label ?? ""})\n` +
                  `일진 ${fortune?.ganja ?? ""} · ${fortune?.sipsin ?? ""}\n` +
                  `${fortune?.summary?.headline ?? ""}\n` +
                  `행운의 색 ${fortune?.lucky.color.name ?? ""} · 숫자 ${fortune?.lucky.number ?? ""} · ` +
                  `방향 ${fortune?.lucky.direction ?? ""}\n\n달서당에서 무료로 봤어요 🌙`
                }
                image={
                  result && engine && fortune
                    ? {
                        dayGanja: result.pillars.day.gan + result.pillars.day.zhi,
                        dayHanja: result.dayGanHanja + result.dayZhiHanja,
                        strongest: result.ohaeng.strongest,
                        weakest: result.ohaeng.weakest,
                        todayScore: fortune.score,
                        todayLabel: fortune.band.label,
                        todayGanja: fortune.ganja,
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
                    setNatal(null);
                    setNote(null);
                    setCalDetail(null);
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
