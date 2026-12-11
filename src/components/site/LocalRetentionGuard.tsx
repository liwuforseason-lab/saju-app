"use client";

import { useEffect } from "react";
import { clearExpiredLocalData } from "@/lib/local-saju-data";

/**
 * 로그인 세션이 이미 사라진 뒤에도 브라우저에 기억해 둔 30일 만료 시각이 지났으면
 * 이 기기의 사주 입력·보드 초안(localStorage·sessionStorage)을 지웁니다.
 * 모든 페이지에서 한 번 실행됩니다(지울 것이 없으면 아무 일도 하지 않음).
 */
export default function LocalRetentionGuard() {
  useEffect(() => {
    clearExpiredLocalData();
  }, []);

  return null;
}
