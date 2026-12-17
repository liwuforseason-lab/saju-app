"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AdSlot from "@/components/ads/AdSlot";
import { useMySaju } from "@/components/auth/useMySaju";
import BirthFields, { EMPTY_BIRTH, type BirthValue } from "@/components/board/BirthFields";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import InputPrivacyNote from "@/components/site/InputPrivacyNote";
import SiteHeader from "@/components/site/SiteHeader";
import ShareMenu from "@/components/share/ShareMenu";
import { PRODUCTS, productOf, reportPath, type ReportType } from "@/lib/products";
import { buildReport, type ReportDoc } from "@/lib/reports";
import { validateBirth, futureBirthMessage } from "@/lib/birth-validation";
import {
  clearSajuInput,
  isBirthComplete,
  readGunghapForReport,
  readSajuInput,
  saveSajuInput,
} from "@/lib/browser-session";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  type: ReportType;
}

function readBirth(params: URLSearchParams, prefix = ""): BirthValue {
  const year = Number(params.get(`${prefix}y`));
  const month = Number(params.get(`${prefix}m`));
  const day = Number(params.get(`${prefix}d`));
  if (!Number.isFinite(year) || year < 1900) return EMPTY_BIRTH;
  const timeRaw = Number(params.get(`${prefix}t`));
  return {
    gender: (params.get(`${prefix}g`) as BirthValue["gender"]) ?? "n",
    calendar: params.get(`${prefix}cal`) === "lunar" ? "lunar" : "solar",
    leap: params.get(`${prefix}leap`) === "1",
    year,
    month: Number.isFinite(month) && month >= 1 ? month : 1,
    day: Number.isFinite(day) && day >= 1 ? day : 1,
    timeIndex: Number.isFinite(timeRaw) ? Math.max(-1, Math.min(11, timeRaw)) : -1,
  };
}

export default function ReportScreen({ type }: Props) {
  const search = useSearchParams();
  const product = productOf(type) ?? PRODUCTS[0];
  const topRef = useRef<HTMLDivElement | null>(null);

  const [engine, setEngine] = useState<SajuEngine | null>(null);
  const [name, setName] = useState("");
  const [birth, setBirth] = useState<BirthValue>(EMPTY_BIRTH);
  const [partnerName, setPartnerName] = useState("");
  const [partnerBirth, setPartnerBirth] = useState<BirthValue>({ ...EMPTY_BIRTH });
  const [result, setResult] = useState<SajuResult | null>(null);
  const [doc, setDoc] = useState<ReportDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const autoRan = useRef(false);
  const [paramsReady, setParamsReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // 로그인한 계정에 저장된 내 사주로 입력 칸을 채워 둡니다(주소·지난 입력이 없을 때).
  const { saju: mySaju, loading: mySajuLoading } = useMySaju();
  const savedFilled = useRef(false);
  const [filledFromSaved, setFilledFromSaved] = useState(false);

  useEffect(() => {
    void import("@/lib/saju").then((module) => setEngine(module.Saju));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(search?.toString() ?? "");
    if (params.toString()) {
      setName((params.get("n") ?? "").slice(0, 12));
      setBirth(readBirth(params));
      setPartnerName((params.get("bn") ?? "").slice(0, 12));
      setPartnerBirth({ ...readBirth(params, "b"), year: Number(params.get("by")) || 0 });
      setParamsReady(true);
      return;
    }
    // 궁합 보드에서 넘어온 경우: 주소 대신 브라우저 상태로 두 사람 정보를 받습니다.
    if (type === "gunghap") {
      const pair = readGunghapForReport();
      if (pair) {
        setName(pair.me.name ?? "");
        setBirth({
          gender: pair.me.gender,
          calendar: pair.me.calendar,
          leap: pair.me.leap,
          year: pair.me.year,
          month: pair.me.month,
          day: pair.me.day,
          timeIndex: pair.me.timeIndex,
        });
        setPartnerName(pair.partner.name ?? "");
        setPartnerBirth({
          gender: pair.partner.gender,
          calendar: pair.partner.calendar,
          leap: pair.partner.leap,
          year: pair.partner.year,
          month: pair.partner.month,
          day: pair.partner.day,
          timeIndex: pair.partner.timeIndex,
        });
        setParamsReady(true);
        return;
      }
    }
    // 주소에 정보가 없으면 이 탭에서 마지막으로 넣은 생년월일(/saju·/today·/board)을 그대로 씁니다.
    const shared = readSajuInput();
    if (shared && isBirthComplete(shared)) {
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
      setDraftRestored(true);
    }
    setParamsReady(true);
  }, [search, type]);

  // 저장된 내 사주로 입력 칸 채우기 (주소로 온 사주·지난 입력이 없을 때만)
  useEffect(() => {
    if (savedFilled.current || mySajuLoading || !paramsReady) return;
    savedFilled.current = true;
    if (!mySaju || draftRestored) return;
    const params = new URLSearchParams(search?.toString() ?? "");
    if (params.get("y")) return;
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
    setFilledFromSaved(true);
  }, [mySaju, mySajuLoading, paramsReady, draftRestored, search]);

  const compute = useCallback(async () => {
    if (!engine) return;
    const invalid =
      validateBirth({
        calendar: birth.calendar,
        leap: birth.calendar === "lunar" ? birth.leap : false,
        year: birth.year,
        month: birth.month,
        day: birth.day,
      }) ??
      (type === "gunghap"
        ? validateBirth({
            calendar: partnerBirth.calendar,
            leap: partnerBirth.calendar === "lunar" ? partnerBirth.leap : false,
            year: partnerBirth.year,
            month: partnerBirth.month,
            day: partnerBirth.day,
          })
        : null);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const mine = engine.computeSaju({
        name: name.trim(),
        gender: birth.gender,
        calendar: birth.calendar,
        leap: birth.calendar === "lunar" ? birth.leap : false,
        year: birth.year,
        month: birth.month,
        day: birth.day,
        timeIndex: birth.timeIndex,
      });

      let partner: SajuResult | null = null;
      if (type === "gunghap") {
        partner = engine.computeSaju({
          name: partnerName.trim(),
          gender: partnerBirth.gender,
          calendar: partnerBirth.calendar,
          leap: partnerBirth.calendar === "lunar" ? partnerBirth.leap : false,
          year: partnerBirth.year,
          month: partnerBirth.month,
          day: partnerBirth.day,
          timeIndex: partnerBirth.timeIndex,
        });
      }

      const future =
        futureBirthMessage(mine.solar) ??
        (partner ? futureBirthMessage(partner.solar) : null);
      if (future) {
        setError(future);
        return;
      }

      const built = buildReport(type, engine, mine, partner ?? undefined);
      if (!built) throw new Error("리포트를 만들지 못했어요.");

      setResult(mine);
      setDoc(built);
      // 다른 사주 화면(/saju·/today·/board)과 같은 생년월일을 나눠 씁니다.
      saveSajuInput({ name, ...birth });
      window.setTimeout(() => {
        topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "생년월일을 다시 확인해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }, [birth, engine, name, partnerBirth, partnerName, type]);

  /** 궁합 보드처럼 생년월일이 실려 온 경우엔 입력값이 반영된 뒤 바로 계산합니다. */
  useEffect(() => {
    if (!paramsReady || autoRan.current || !engine) return;
    const params = new URLSearchParams(search?.toString() ?? "");
    const hasParams = Boolean(params.get("y"));
    const hasPair = type === "gunghap" && Boolean(readGunghapForReport());
    if (!hasParams && !hasPair) return;
    autoRan.current = true;
    void compute();
  }, [compute, engine, paramsReady, search, type]);

  const sections = useMemo(
    () =>
      doc?.sections.map((section) => ({
        ...section,
        paragraphs: section.paragraphs.filter((paragraph) => paragraph.trim().length > 0),
        bullets: section.bullets?.filter((bullet) => bullet.trim().length > 0) ?? [],
      })) ?? [],
    [doc],
  );

  return (
    <>
      <main className="app app--wide" ref={topRef}>
        <SiteHeader back title={product.title} />

        <section className={`page-hero page-hero--${product.accent}`}>
          <p className="page-hero__kicker">
            {product.emoji} 무료 풀이 · {product.hanja}
          </p>
          <h1>{product.title}</h1>
          <p>{product.lead}</p>
        </section>

        {!doc ? (
          <section className="card report-form">
            <div className="card__head">
              <h2>생년월일을 알려 주세요</h2>
              <span className="card__sub">무료 · 로그인 없이</span>
            </div>
            <p className="body">
              사주는 태어난 해·달·일·시로 계산해요. 모르는 항목은 비워 두어도 괜찮아요.
            </p>

            <div className="field field--tight">
              <label className="field__label" htmlFor="report-name">
                이름 (선택)
              </label>
              <input
                className="input"
                id="report-name"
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
              idPrefix="me"
            />

            <InputPrivacyNote />

            {filledFromSaved ? (
              <p className="hint hint--saved">
                저장된 내 사주로 채워 뒀어요. 그대로 풀이를 봐도 되고, 다른 사람 사주는
                고쳐서 볼 수 있어요.
              </p>
            ) : null}

            {draftRestored ? (
              <p className="hint">
                이 탭에서 마지막으로 넣은 생년월일이에요.{" "}
                <button
                  className="link"
                  type="button"
                  onClick={() => {
                    clearSajuInput();
                    setBirth({ ...EMPTY_BIRTH });
                    setName("");
                    setDraftRestored(false);
                  }}
                >
                  지우기
                </button>
              </p>
            ) : null}

            {type === "gunghap" ? (
              <div className="report-partner">
                <h4>상대방</h4>
                <div className="field field--tight">
                  <label className="field__label" htmlFor="partner-name">
                    상대 이름 (선택)
                  </label>
                  <input
                    className="input"
                    id="partner-name"
                    type="text"
                    maxLength={12}
                    placeholder="예: 지우"
                    value={partnerName}
                    onChange={(event) => setPartnerName(event.target.value)}
                  />
                </div>
                <BirthFields
                  value={partnerBirth}
                  onChange={(patch) => setPartnerBirth((prev) => ({ ...prev, ...patch }))}
                  idPrefix="partner"
                  timeLabel="상대방 태어난 시간"
                />
              </div>
            ) : null}

            {error ? (
              <p className="form__error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              className="btn btn--primary btn--full"
              type="button"
              onClick={() => void compute()}
              disabled={busy || !engine}
            >
              {busy ? "계산 중…" : "무료로 풀이 보기"}
              <span className="btn__arrow">→</span>
            </button>
          </section>
        ) : (
          <>
            <section className="report-summary">
              <p className="report-summary__kicker">
                {result?.input.name ? `${result.input.name} 님` : "나의"} 리포트
              </p>
              <h2>{doc.headline}</h2>
              <div className="report-chips">
                {doc.chips.map((chip) => (
                  <div className="report-chip" key={chip.label}>
                    <span>{chip.label}</span>
                    <b>{chip.value}</b>
                  </div>
                ))}
              </div>
              {doc.previewParagraphs.map((paragraph, index) => (
                <p className="report-summary__text" key={index}>
                  {paragraph}
                </p>
              ))}
            </section>

            <AdSlot variant="top" />

            <section className="report-full">
              {sections.map((section) => (
                <article className="report-block" key={section.heading}>
                  <h3>{section.heading}</h3>
                  {section.paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph.replace(/\*\*/g, "")}</p>
                  ))}
                  {section.bullets && section.bullets.length ? (
                    <ul>
                      {section.bullets.map((bullet, index) => (
                        <li key={index}>{bullet.replace(/\*\*/g, "")}</li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              ))}
              <p className="report-closing">{doc.closing}</p>
              <div className="report-actions">
                <ShareMenu
                  title={`${product.title} — 달서당`}
                  description={`${doc.headline}\n달서당에서 무료로 봐요 🌙`}
                  getUrl={() => `${window.location.origin}${reportPath(type)}`}
                  buttonTitle="내 풀이도 보기"
                  summaryText={`${doc.headline}\n\n달서당에서 무료로 봤어요 🌙\n${doc.chips
                    .slice(0, 3)
                    .map((chip) => `${chip.label} ${chip.value}`)
                    .join(" · ")}`}
                  image={
                    result
                      ? {
                          dayGanja: result.pillars.day.gan + result.pillars.day.zhi,
                          dayHanja: result.dayGanHanja + result.dayZhiHanja,
                          strongest: result.ohaeng.strongest,
                          weakest: result.ohaeng.weakest,
                          todayScore: result.today?.score ?? null,
                          todayLabel: result.today?.band.label ?? "",
                          todayGanja: result.today?.ganja ?? "",
                        }
                      : null
                  }
                  label="공유하기"
                  variant="soft"
                  onNote={(message) => setMessage(message)}
                />
                <Link className="btn btn--soft btn--sm" href="/my" prefetch={false}>
                  보관함에서 다시 보기
                </Link>
                <button
                  className="btn btn--soft btn--sm"
                  type="button"
                  onClick={() => setDoc(null)}
                >
                  다른 사주 보기
                </button>
              </div>
              {message ? (
                <p className="hint" role="status">
                  {message}
                </p>
              ) : null}
            </section>

            <section className="cta-band">
              <p>오늘의 기운까지 함께 보고 싶다면</p>
              <h2>내 사주 전체와 띠별 운세</h2>
              <div className="cta-band__row">
                <Link className="btn btn--primary" href="/saju" prefetch={false}>
                  사주 전체 보기
                </Link>
                <Link className="btn btn--soft" href="/zodiac" prefetch={false}>
                  띠별 운세
                </Link>
              </div>
            </section>

            <AdSlot variant="middle" />

            <section className="home-menu">
              <div className="sec-head">
                <p className="sec-head__kicker">모두 무료예요</p>
                <h2>이어서 볼 만한 풀이</h2>
              </div>
              <div className="menu-grid">
                {PRODUCTS.filter((item) => item.type !== type).map((item) => (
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
