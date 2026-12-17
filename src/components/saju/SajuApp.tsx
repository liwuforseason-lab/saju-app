"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AuthChip from "@/components/auth/AuthChip";
import { RETENTION_EXPIRED_EVENT, useAuth } from "@/components/auth/useAuth";
import { useMySaju } from "@/components/auth/useMySaju";
import BrandMark from "@/components/site/BrandMark";
import DesktopNav from "@/components/site/DesktopNav";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import FormScreen from "@/components/saju/FormScreen";
import IntroScreen from "@/components/saju/IntroScreen";
import LoadingScreen from "@/components/saju/LoadingScreen";
import ResultScreen from "@/components/saju/ResultScreen";
import {
  DEFAULT_FORM,
  birthFromResult,
  formFromSearchParams,
  pad2,
  type FormState,
} from "@/lib/form";
import { seoulToday } from "@/lib/seoul-date";
import { validateBirth, futureBirthMessage } from "@/lib/birth-validation";
import {
  isBirthComplete,
  readSajuDraft,
  readSajuInput,
  saveSajuDraft,
} from "@/lib/browser-session";
import { clearPendingSaju, peekPendingSaju, rememberPendingSaju, sameBirth } from "@/lib/my-saju";
import { profileToForm, setActiveProfileId } from "@/lib/saju-profiles";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

type Step = "intro" | "form" | "loading" | "result";

function SajuFlow() {
  const { show } = useToast();
  const { loading: authLoading, user } = useAuth();

  // 30일 보관 만료로 자동 로그아웃되면 화면 어디에 있든 알려 줍니다.
  useEffect(() => {
    const onExpired = () => {
      show(
        "30일 보관 기간이 지나 저장 정보를 지우고 로그아웃했어요. 다시 로그인하면 새로 시작할 수 있어요.",
      );
    };
    window.addEventListener(RETENTION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(RETENTION_EXPIRED_EVENT, onExpired);
  }, [show]);
  const { saju: mySaju, loading: mySajuLoading, save: saveToAccount } = useMySaju();

  const [step, setStep] = useState<Step>("intro");
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [engine, setEngine] = useState<SajuEngine | null>(null);
  const [result, setResult] = useState<SajuResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dateLabel, setDateLabel] = useState("");
  const [sharedLinkHandled, setSharedLinkHandled] = useState(false);
  /** URL 쿼리는 마운트 후에 읽습니다(정적 HTML 에 인트로를 그대로 담기 위해). */
  const [search, setSearch] = useState<string | null>(null);

  /** 저장된 내 사주는 한 번만 폼에 채웁니다(사용자가 고친 값을 덮지 않도록). */
  const prefilled = useRef(false);
  /** 이 탭에서 마지막으로 넣은 생년월일 (인트로의 '이어서 보기') */
  const [recentInput, setRecentInput] = useState<FormState | null>(null);
  /** 로그인 전에 보던 사주는 로그인 직후 한 번만 자동 저장합니다. */
  const pendingHandled = useRef(false);
  const resultRef = useRef<SajuResult | null>(null);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    const today = seoulToday();
    setDateLabel(
      `${today.year}.${pad2(today.month)}.${pad2(today.day)} ${today.weekday}`,
    );
  }, []);

  useEffect(() => {
    setSearch(window.location.search.replace(/^\?/, ""));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const updateForm = useCallback((patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError(null);
  }, []);

  const runSaju = useCallback(
    async (nextForm: FormState, options?: { fromShareLink?: boolean; keepUrl?: boolean }) => {
      // 계산 전에 입력을 먼저 검증합니다. (없는 날짜·미래 날짜를 조용히 바꾸지 않음)
      const invalid = validateBirth({
        calendar: nextForm.calendar,
        leap: nextForm.calendar === "lunar" ? nextForm.leap : false,
        year: nextForm.year,
        month: nextForm.month,
        day: nextForm.day,
      });
      if (invalid) {
        setError(invalid);
        setStep("form");
        return;
      }

      setBusy(true);
      setError(null);
      try {
        const { Saju, computeSaju } = await import("@/lib/saju");
        const computed = computeSaju({
          name: nextForm.name.trim(),
          gender: nextForm.gender,
          calendar: nextForm.calendar,
          leap: nextForm.calendar === "lunar" ? nextForm.leap : false,
          year: nextForm.year,
          month: nextForm.month,
          day: nextForm.day,
          timeIndex: nextForm.timeIndex,
        });

        const future = futureBirthMessage(computed.solar);
        if (future) {
          setError(future);
          setStep("form");
          return;
        }

        setEngine(Saju);
        setResult(computed);
        resultRef.current = computed;
        setForm(nextForm);
        setStep("loading");
        // 주소에는 출생정보를 넣지 않습니다. 새로고침 복원용으로만 브라우저에 담아 둡니다.
        saveSajuDraft(nextForm);
        if (options?.fromShareLink) show("공유된 사주를 열었어요");
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "사주를 계산하지 못했어요. 생년월일을 다시 확인해 주세요.",
        );
        setStep("form");
      } finally {
        setBusy(false);
      }
    },
    [show],
  );

  // 주소에 실린 값(예전 공유 링크) 또는 새로고침 시 브라우저에 남긴 입력으로 화면을 잇습니다.
  // 이 탭에서 다른 사주 화면(/today·/board·/report)에 넣은 입력도 그대로 이어받습니다.
  useEffect(() => {
    if (sharedLinkHandled || search === null) return;
    setSharedLinkHandled(true);

    const params = new URLSearchParams(search);
    const shared = readSajuInput();
    const hasShared = isBirthComplete(shared);

    if (search) {
      const parsed = formFromSearchParams(params);
      if (parsed) {
        setForm(parsed);
        void runSaju(parsed, { fromShareLink: true, keepUrl: true });
        return;
      }
    }

    // 홈·'저장 삭제' 뒤처럼 입력 폼으로 바로 들어오는 경우 (보던 결과보다 먼저)
    if (params.get("start") === "form") {
      try {
        window.history.replaceState(null, "", "/saju");
      } catch {
        /* 주소를 바꾸지 못해도 폼은 그대로 엽니다. */
      }
      if (hasShared && shared) {
        setForm(shared);
        setRecentInput(shared);
      }
      setStep("form");
      return;
    }

    // 새로고침·뒤로가기로 들어왔거나 방금 넘어온 이동이면 보던 사주를 그대로 보여 줍니다.
    const draft = readSajuDraft();
    if (draft && isBirthComplete(draft)) {
      setForm(draft);
      if (hasShared) setRecentInput(shared);
      void runSaju(draft, { keepUrl: true });
      return;
    }

    // 홈·다른 화면에서 '내 사주 바로 보기'로 들어온 경우(?start=run) — 최근 입력으로 바로 풉니다.
    if (params.get("start") === "run" && hasShared && shared) {
      try {
        window.history.replaceState(null, "", "/saju");
      } catch {
        /* 주소를 바꾸지 못해도 풀이는 그대로 진행합니다. */
      }
      setForm(shared);
      void runSaju(shared, { keepUrl: true });
      return;
    }

    // 인트로부터 시작하되, 이 탭에서 넣은 값이 있으면 채워 두고 '이어서 보기'를 보여 줍니다.
    if (hasShared && shared) {
      setForm(shared);
      setRecentInput(shared);
    }
  }, [search, runSaju, sharedLinkHandled]);

  // 로그인한 상태로 들어오면 저장된 내 사주를 폼에 채워 둡니다.
  // (이 탭에서 방금 넣은 값이 있으면 그 값이 우선입니다)
  useEffect(() => {
    if (prefilled.current || mySajuLoading) return;
    if (search === null) return;
    // 공유 링크(?y=…)가 있으면 그 사주가 우선입니다.
    if (search && formFromSearchParams(new URLSearchParams(search))) {
      prefilled.current = true;
      return;
    }
    prefilled.current = true;
    if (isBirthComplete(readSajuInput())) return;
    if (!mySaju) return;
    setForm(mySaju);
  }, [mySaju, mySajuLoading, search]);

  // 로그인 전에 보던 사주를 로그인하고 돌아왔을 때: 화면에 그대로 보여 주고 계정에 저장
  useEffect(() => {
    if (pendingHandled.current || authLoading || !user) return;
    const pending = peekPendingSaju();
    if (!pending) return;
    pendingHandled.current = true;

    void (async () => {
      const already = resultRef.current;
      if (already && sameBirth(birthFromResult(already), pending)) {
        clearPendingSaju();
        const outcome = await saveToAccount({
          form: pending,
          result: already,
          summary: engine?.summaryText(already),
          withReading: true,
        });
        show(
          outcome.ok
            ? "로그인한 계정에 이 사주를 저장했어요."
            : outcome.message ?? "사주를 저장하지 못했어요.",
        );
        return;
      }

      let computed: SajuResult | null = null;
      try {
        const { Saju, computeSaju } = await import("@/lib/saju");
        computed = computeSaju({
          name: pending.name.trim(),
          gender: pending.gender,
          calendar: pending.calendar,
          leap: pending.calendar === "lunar" ? pending.leap : false,
          year: pending.year,
          month: pending.month,
          day: pending.day,
          timeIndex: pending.timeIndex,
        });
        setEngine(Saju);
        setResult(computed);
        resultRef.current = computed;
        setForm(pending);
        setStep("result");
        saveSajuDraft(pending);
      } catch {
        /* 계산이 안 되면 저장도 건너뜁니다. */
      }

      clearPendingSaju();

      const outcome = await saveToAccount({
        form: pending,
        result: computed ?? undefined,
        summary: computed ? engine?.summaryText(computed) : undefined,
        withReading: Boolean(computed),
      });
      show(
        outcome.ok
          ? "로그인한 계정에 이 사주를 저장했어요. 다음부터는 바로 보여 드릴게요."
          : outcome.message ?? "사주를 저장하지 못했어요.",
      );
    })();
  }, [authLoading, user, engine, saveToAccount, show]);

  const onLoadingDone = useCallback(() => setStep("result"), []);

  const openSavedSaju = useCallback(() => {
    if (!mySaju) return;
    void runSaju(mySaju);
  }, [mySaju, runSaju]);

  const rememberForLogin = useCallback(() => {
    if (!result) return;
    rememberPendingSaju(birthFromResult(result));
  }, [result]);

  return (
    <>
      <div className="ambient" aria-hidden="true">
        <span className="ambient__glow ambient__glow--a" />
        <span className="ambient__glow ambient__glow--b" />
        <span className="ambient__star" style={{ "--x": "12%", "--y": "18%", "--s": "2px", "--d": "0s" } as React.CSSProperties} />
        <span className="ambient__star" style={{ "--x": "82%", "--y": "12%", "--s": "3px", "--d": ".7s" } as React.CSSProperties} />
        <span className="ambient__star" style={{ "--x": "70%", "--y": "38%", "--s": "2px", "--d": "1.4s" } as React.CSSProperties} />
        <span className="ambient__star" style={{ "--x": "22%", "--y": "56%", "--s": "2px", "--d": "2.1s" } as React.CSSProperties} />
        <span className="ambient__star" style={{ "--x": "88%", "--y": "66%", "--s": "2px", "--d": "1.1s" } as React.CSSProperties} />
        <span className="ambient__star" style={{ "--x": "8%", "--y": "84%", "--s": "3px", "--d": "2.6s" } as React.CSSProperties} />
      </div>

      <main className="app app--with-tabs" id="app">
        <header className="topbar">
          <button
            className="brand"
            type="button"
            id="brandBtn"
            onClick={() => setStep("intro")}
          >
            <BrandMark className="brand__mark" />
            <span className="brand__text">달서당</span>
          </button>
          <DesktopNav className="topbar__nav" />
          <div className="topbar__right">
            <span className="topbar__date">{dateLabel}</span>
            <AuthChip onLoginIntent={rememberForLogin} />
          </div>
        </header>

        {step === "intro" ? (
          <IntroScreen
            onStart={() => setStep("form")}
            savedName={mySaju ? mySaju.name || "" : null}
            onViewSaved={mySaju ? openSavedSaju : undefined}
            recentInput={
              recentInput && !(mySaju && sameBirth(recentInput, mySaju)) ? recentInput : null
            }
            onViewRecent={
              recentInput ? () => void runSaju(recentInput) : undefined
            }
          />
        ) : null}

        {step === "form" ? (
          <FormScreen
            form={form}
            onChange={updateForm}
            onSubmit={() => void runSaju(form)}
            onBack={() => setStep("intro")}
            error={error}
            busy={busy}
            savedName={mySaju ? mySaju.name || "" : null}
            onPickProfile={(profile) => {
              const next = profileToForm(profile);
              setActiveProfileId(profile.id);
              setForm(next);
              void runSaju(next);
            }}
          />
        ) : null}

        {step === "loading" ? <LoadingScreen onDone={onLoadingDone} /> : null}

        {step === "result" && engine && result ? (
          <ResultScreen
            engine={engine}
            result={result}
            onRestart={() => setStep("form")}
          />
        ) : null}
      </main>
    </>
  );
}

export default function SajuApp() {
  return (
    <ToastProvider>
      <SajuFlow />
    </ToastProvider>
  );
}
