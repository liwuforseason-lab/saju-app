"use client";

import { useEffect } from "react";

/**
 * 서비스 워커 등록 (PWA · 오프라인 fallback).
 *
 * - 운영 빌드에서만 등록합니다. (개발 모드의 빠른 새로고침과 캐시가 부딪히지 않게)
 * - `/sw.js` 는 정적 파일·오프라인 안내만 다루고, `/api/*`·`/auth/*` 응답은 캐시하지 않습니다.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* 등록 실패는 앱 사용에 영향이 없습니다(설치 버튼만 나타나지 않음). */
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
