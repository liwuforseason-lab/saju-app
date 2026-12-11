"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { clearStoredSajuData, retentionExpiryFromMetadata } from "@/lib/local-saju-data";

/** 30일 보관 만료로 자동 로그아웃될 때 화면에 알리는 이벤트 */
export const RETENTION_EXPIRED_EVENT = "dalseodang:retention-expired";

interface AuthState {
  configured: boolean;
  loading: boolean;
  user: User | null;
}

/** 브라우저에서 현재 로그인 상태를 구독합니다. Supabase 미설정이면 configured=false. */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    configured: isSupabaseConfigured,
    loading: isSupabaseConfigured,
    user: null,
  });

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setState({ configured: false, loading: false, user: null });
      return;
    }

    let alive = true;
    let signingOut = false;

    /** 30일이 지난 세션이면 브라우저 저장을 비우고 로그아웃합니다. */
    const checkRetention = (metadata: unknown) => {
      const expiry = retentionExpiryFromMetadata(metadata);
      if (expiry === null || expiry > Date.now() || signingOut) return false;
      signingOut = true;
      clearStoredSajuData();
      try {
        window.dispatchEvent(new CustomEvent(RETENTION_EXPIRED_EVENT));
      } catch {
        /* 무시 */
      }
      // 서버에도 만료를 알려 데이터를 지우게 합니다(세션을 먼저 끊으면 서버가 지울 기회를 잃음).
      // DELETE 는 만료된 세션이면 서버가 저장 데이터를 지우고 401 을 돌려줍니다.
      void fetch("/api/my-saju", { method: "DELETE", credentials: "same-origin", cache: "no-store" })
        .catch(() => null)
        .finally(() => {
          void supabase.auth.signOut();
        });
      return true;
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!alive) return;
      if (data.user && checkRetention(data.user.user_metadata)) {
        setState({ configured: true, loading: false, user: null });
        return;
      }
      setState({ configured: true, loading: false, user: data.user ?? null });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      if (session?.user && checkRetention(session.user.user_metadata)) {
        setState({ configured: true, loading: false, user: null });
        return;
      }
      setState({
        configured: true,
        loading: false,
        user: session?.user ?? null,
      });
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  return state;
}

/** 카카오 계정 닉네임(없으면 이름, 그것도 없으면 "회원"). */
export function displayName(user: User | null): string {
  if (!user) return "회원";
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const candidates = [
    meta.nickname,
    meta.name,
    meta.full_name,
    meta.preferred_username,
    typeof meta.user_name === "string" ? meta.user_name : null,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim().slice(0, 12);
  }
  return user.email ? user.email.split("@")[0].slice(0, 12) : "회원";
}
