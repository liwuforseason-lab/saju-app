"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearStoredSajuData } from "@/lib/local-saju-data";

interface Props {
  /** 삭제 뒤 이동할 곳 */
  redirectTo?: string;
  /** 버튼 모양 */
  variant?: "button" | "link";
  /** 남은 보관일 안내 (예: 2027년 1월 10일까지) */
  expiresLabel?: string | null;
  className?: string;
}

/**
 * '저장 삭제' — 로그인해 저장한 사주·풀이·궁합 보드를 즉시 지웁니다.
 *
 * - DELETE /api/my-saju: 서버 데이터 삭제 + 저장 포인터 제거 + 세션 종료
 * - 브라우저에 남은 입력값·보드 초안 정리
 * - 화면은 로그아웃 상태로 바뀌고 토스트로 결과를 알립니다.
 * 한 번 더 확인을 받은 뒤에만 지웁니다(되돌릴 수 없음).
 */
export default function DeleteSavedData({
  redirectTo = "/",
  variant = "button",
  expiresLabel,
  className,
}: Props) {
  const router = useRouter();
  const { show } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<"idle" | "deleting" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const redirectTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimer.current !== null) window.clearTimeout(redirectTimer.current);
    };
  }, []);

  const remove = useCallback(async () => {
    setStatus("deleting");
    setMessage(null);
    try {
      const response = await fetch("/api/my-saju", {
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as
        | { message?: string; deleted?: Record<string, number> }
        | null;

      if (!response.ok) {
        setStatus("error");
        setMessage(data?.message ?? "저장한 정보를 지우지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }

      const removed = clearStoredSajuData();
      const counts = data?.deleted ?? {};
      const detail = [
        counts.profiles ? `사주 ${counts.profiles}개` : null,
        counts.readings ? `풀이 ${counts.readings}개` : null,
        counts.boards ? `궁합 보드 ${counts.boards}개` : null,
        removed ? `브라우저 저장 ${removed}개` : null,
      ]
        .filter(Boolean)
        .join(" · ");

      // 서버에서 이미 로그아웃했지만, 화면의 로그인 표시도 바로 맞춥니다.
      try {
        await getSupabaseBrowserClient()?.auth.signOut();
      } catch {
        /* 이미 세션이 없을 수 있습니다. */
      }

      setStatus("done");
      setConfirming(false);
      show(
        detail
          ? `저장한 정보를 지웠어요 — ${detail}`
          : "저장한 정보가 없어 계정의 저장 표시만 정리했어요",
      );

      redirectTimer.current = window.setTimeout(() => {
        router.replace(redirectTo);
        router.refresh();
      }, 900);
    } catch {
      setStatus("error");
      setMessage("네트워크 문제로 지우지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }, [redirectTo, router, show]);

  if (status === "done") {
    return (
      <p className="save-panel save-panel--done" role="status">
        저장한 사주·풀이·궁합 보드를 모두 지우고 로그아웃했어요. 이동 중…
      </p>
    );
  }

  return (
    <div className={`saved-delete${className ? ` ${className}` : ""}`}>
      {!confirming ? (
        <button
          type="button"
          className={variant === "link" ? "link saved-delete__open" : "btn btn--line btn--sm saved-delete__open"}
          onClick={() => setConfirming(true)}
          disabled={status === "deleting"}
        >
          저장 삭제
        </button>
      ) : (
        <div className="save-panel save-panel--danger" role="alert">
          <strong>저장한 정보를 모두 지울까요?</strong>
          <p>
            서버와 이 브라우저에 저장된 <b>사주·풀이·궁합 보드</b>가 바로 지워지고{" "}
            <b>로그아웃</b>돼요. 되돌릴 수 없어요.
          </p>
          <div className="save-panel__row">
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={() => void remove()}
              disabled={status === "deleting"}
            >
              {status === "deleting" ? "지우는 중…" : "모두 지우기"}
            </button>
            <button
              type="button"
              className="link"
              onClick={() => setConfirming(false)}
              disabled={status === "deleting"}
            >
              취소
            </button>
          </div>
        </div>
      )}

      {expiresLabel ? (
        <p className="saved-delete__note">
          저장한 정보는 <b>{expiresLabel}</b>까지 보관된 뒤 자동으로 지워지고 로그아웃돼요.
        </p>
      ) : null}
      {message ? (
        <p className="saved-delete__error" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}
