"use client";

import { useCallback, useEffect, useState } from "react";
import {
  loadMySaju,
  MY_SAJU_EVENT,
  saveMySaju,
  type MySaju,
  type SaveMySajuPayload,
  type SaveMySajuResult,
} from "@/lib/my-saju";

interface MySajuState {
  /** 로그인한 계정의 기본 사주 (없거나 비로그인이면 null) */
  saju: MySaju | null;
  loading: boolean;
  saving: boolean;
  save: (payload: SaveMySajuPayload) => Promise<SaveMySajuResult>;
  /** 저장 직후 등 계정 사본을 다시 읽습니다. */
  reload: () => Promise<void>;
}

/**
 * 로그인한 계정의 기본 사주를 읽고 저장합니다.
 * 비로그인 상태에서는 항상 null — 화면이 다른 사람 정보로 채워지지 않습니다.
 */
export function useMySaju(): MySajuState {
  const [saju, setSaju] = useState<MySaju | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadMySaju().then((value) => {
      if (!alive) return;
      setSaju(value);
      setLoading(false);
    });

    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<MySaju | null>).detail;
      setSaju(detail ?? null);
      setLoading(false);
    };
    window.addEventListener(MY_SAJU_EVENT, onUpdate);

    return () => {
      alive = false;
      window.removeEventListener(MY_SAJU_EVENT, onUpdate);
    };
  }, []);

  const save = useCallback(
    async (payload: SaveMySajuPayload): Promise<SaveMySajuResult> => {
      setSaving(true);
      try {
        const result = await saveMySaju(payload);
        if (result.ok) setSaju(result.saju);
        return result;
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  const reload = useCallback(async () => {
    const value = await loadMySaju(true);
    setSaju(value);
    setLoading(false);
  }, []);

  return { saju, loading, saving, save, reload };
}
