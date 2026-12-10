"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AuthChip from "@/components/auth/AuthChip";
import { useAuth } from "@/components/auth/useAuth";
import { useMySaju } from "@/components/auth/useMySaju";
import BrandMark from "@/components/site/BrandMark";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import FormScreen from "@/components/saju/FormScreen";
import IntroScreen from "@/components/saju/IntroScreen";
import LoadingScreen from "@/components/saju/LoadingScreen";
import ResultScreen from "@/components/saju/ResultScreen";
import {
  DEFAULT_FORM,
  WEEK_LABELS,
  birthFromResult,
  formFromSearchParams,
  pad2,
  type FormState,
} from "@/lib/form";
import { clearPendingSaju, peekPendingSaju, rememberPendingSaju, sameBirth } from "@/lib/my-saju";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

type Step = "intro" | "form" | "loading" | "result";

function SajuFlow() {
  const { show } = useToast();
  const { loading: authLoading, user } = useAuth();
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
  /** 로그인 전에 보던 사주는 로그인 직후 한 번만 자동 저장합니다. */
  const pendingHandled = useRef(false);
  const resultRef = useRef<SajuResult | null>(null);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    const now = new Date();
    setDateLabel(
      `${now.getFullYear()}.${pad2(now.getMonth() + 1)}.${pad2(now.getDate())} ${
        WEEK_LABELS[now.getDay()]
      }요일`,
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
        setEngine(Saju);
        setResult(computed);
        resultRef.current = computed;
        setForm(nextForm);
        setStep("loading");
        if (!options?.keepUrl && !options?.fromShareLink) {
          // 새로고침해도 같은 사주가 다시 보이도록 주소에 남깁니다.
          try {
            window.history.replaceState(null, "", `/saju?${Saju.toShareParams(computed)}`);
          } catch {
            /* 주소를 바꾸지 못해도 화면은 그대로 동작합니다. */
          }
        }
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

  // 공유 링크(?y=…&m=…&d=…)로 들어오면 자동 계산
  useEffect(() => {
    if (sharedLinkHandled || search === null) return;
    setSharedLinkHandled(true);
    if (!search) return;

    const parsed = formFromSearchParams(new URLSearchParams(search));
    if (!parsed) return;

    setForm(parsed);
    void runSaju(parsed, { fromShareLink: true, keepUrl: true });
  }, [search, runSaju, sharedLinkHandled]);

  // 로그인한 상태로 들어오면 저장된 내 사주를 폼에 채워 둡니다.
  useEffect(() => {
    if (prefilled.current || mySajuLoading) return;
    if (search === null) return;
    // 공유 링크(?y=…)가 있으면 그 사주가 우선입니다.
    if (search && formFromSearchParams(new URLSearchParams(search))) {
      prefilled.current = true;
      return;
    }
    prefilled.current = true;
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
        try {
          window.history.replaceState(null, "", `/saju?${Saju.toShareParams(computed)}`);
        } catch {
          /* 주소를 바꾸지 못해도 됩니다. */
        }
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
