"use client";

import { useCallback, useEffect, useState } from "react";
import {
  dismissInstallNotice,
  installNoticeDismissed,
  isIosDevice,
  isStandalone,
} from "@/lib/pwa";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface Props {
  /** 좁은 카드(홈 아래) / 넓은 안내(설정 화면) */
  variant?: "card" | "panel";
}

/**
 * 홈 화면에 앱처럼 추가하기.
 * - 안드로이드 Chrome: `beforeinstallprompt` 를 잡아 두었다가 버튼으로 설치 창을 띄웁니다.
 * - iOS Safari: 설치 이벤트가 없어 '공유 → 홈 화면에 추가' 순서를 안내합니다.
 * - 설정 화면(panel)은 설치 창을 띄울 수 없어도 기기별 설치 방법을 늘 보여 줍니다.
 * 이미 앱으로 열려 있으면 아무것도 그리지 않습니다.
 */
export default function InstallPrompt({ variant = "card" }: Props) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<"hidden" | "android" | "ios" | "manual">("hidden");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isStandalone()) return;
    if (variant !== "panel" && installNoticeDismissed()) return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setMode("android");
    };
    const onInstalled = () => {
      setMode("hidden");
      setDeferred(null);
    };

    if (isIosDevice()) {
      setMode("ios");
    } else {
      window.addEventListener("beforeinstallprompt", onPrompt);
      // 설정 화면에서는 설치 창이 없어도 방법을 안내합니다.
      if (variant === "panel") setMode("manual");
    }
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [variant]);

  const close = useCallback(() => {
    dismissInstallNotice();
    setMode("hidden");
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        setMessage("홈 화면에 달서당이 추가됐어요.");
        setMode("hidden");
      } else {
        setMessage("언제든 다시 설치할 수 있어요.");
      }
    } catch {
      setMessage("설치 창을 열지 못했어요. 브라우저 메뉴에서 '홈 화면에 추가'를 눌러 주세요.");
    } finally {
      setDeferred(null);
    }
  }, [deferred]);

  if (mode === "hidden") return null;

  return (
    <section className={`install install--${variant}`} aria-label="홈 화면에 앱으로 추가">
      <div className="install__body">
        <p className="install__title">
          <span aria-hidden="true">📱</span> 달서당을 홈 화면에 앱처럼
        </p>
        {mode === "android" ? (
          <p className="install__desc">
            주소창 없이 더 빠르게 열려요. 설치해도 용량은 아주 작아요.
          </p>
        ) : mode === "ios" ? (
          <p className="install__desc">
            아이폰은 <b>공유 버튼</b>을 누르고 <b>‘홈 화면에 추가’</b>를 고르면 앱처럼 열려요.
            (알림도 홈 화면에 추가한 뒤에 켤 수 있어요.)
          </p>
        ) : (
          <p className="install__desc">
            브라우저 오른쪽 위 <b>메뉴(⋮)</b>에서 <b>‘앱 설치’</b> 또는{" "}
            <b>‘홈 화면에 추가’</b>를 고르면 앱처럼 열려요. 설치는 선택이에요.
          </p>
        )}
        {message ? <p className="install__message">{message}</p> : null}
      </div>

      <div className="install__actions">
        {mode === "android" ? (
          <button className="btn btn--primary btn--sm" type="button" onClick={() => void install()}>
            홈 화면에 추가
          </button>
        ) : mode === "ios" ? (
          <span className="install__hint" aria-hidden="true">
            공유 <b>⎋</b> → 홈 화면에 추가
          </span>
        ) : null}
        <button className="install__close" type="button" onClick={close} aria-label="설치 안내 닫기">
          ✕
        </button>
      </div>
    </section>
  );
}
