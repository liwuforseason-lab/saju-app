"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { displayName, useAuth } from "@/components/auth/useAuth";

interface Props {
  /**
   * 로그인을 누르는 순간에 알려 줍니다.
   * 지금 보고 있는 사주를 기억해 두었다가, 로그인하고 돌아오면 계정에 자동 저장합니다.
   */
  onLoginIntent?: () => void;
}

/** 상단 바의 로그인 / 마이페이지 칩. Supabase 미설정이어도 눌러서 안내를 볼 수 있습니다. */
export default function AuthChip({ onLoginIntent }: Props) {
  const { configured, loading, user } = useAuth();
  const pathname = usePathname() || "/";

  if (loading) {
    return <span className="auth-chip auth-chip--muted">…</span>;
  }

  if (!configured || !user) {
    return (
      <Link
        className="auth-chip"
        href={`/login?next=${encodeURIComponent(pathname)}`}
        prefetch={false}
        onClick={() => onLoginIntent?.()}
      >
        로그인
      </Link>
    );
  }

  return (
    <Link className="auth-chip auth-chip--user" href="/my" prefetch={false}>
      <span className="auth-chip__dot" aria-hidden="true" />
      {displayName(user)}
    </Link>
  );
}
