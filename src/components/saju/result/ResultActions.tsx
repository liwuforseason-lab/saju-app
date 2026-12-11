"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DeleteSavedData from "@/components/auth/DeleteSavedData";
import { RETENTION_EXPIRED_EVENT, useAuth } from "@/components/auth/useAuth";
import { useMySaju } from "@/components/auth/useMySaju";
import { useToast } from "@/components/ui/Toast";
import { birthFromResult } from "@/lib/form";
import { rememberPendingSaju, sameBirth } from "@/lib/my-saju";
import { SHARE_OUTCOME_TEXT, shareAnywhere } from "@/lib/share";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

/** 로그인 화면으로 넘길 때 지금 주소를 그대로 돌려받기 위한 next */
function currentPath(): string {
  if (typeof window === "undefined") return "/saju";
  return `${window.location.pathname}${window.location.search}`;
}

/**
 * 결과 화면 상단 액션.
 * - [내 사주에 저장]: 로그인 전이면 방금 본 사주를 기억해 두고 로그인으로 안내,
 *   로그인 후 돌아오면 그 사주가 계정에 자동 저장됩니다.
 * - [카톡으로 공유]: 스크롤 없이 바로 카카오톡 공유 (SDK 실패 시 웹 공유/링크 복사)
 */
export default function ResultActions({ engine, result }: Props) {
  const { configured, loading, user } = useAuth();
  const { saju, save: saveToAccount } = useMySaju();
  const { show } = useToast();
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [promptOpen, setPromptOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    const onExpired = () => {
      show("30일 보관 기간이 지나 저장 정보를 지우고 로그아웃했어요. 다시 로그인하면 새로 시작할 수 있어요.");
    };
    window.addEventListener(RETENTION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(RETENTION_EXPIRED_EVENT, onExpired);
  }, [show]);

  const birth = birthFromResult(result);
  const savedBefore = sameBirth(saju, birth);
  const saved = savedBefore || status === "saved";

  const shareLink = () => `${window.location.origin}/saju`;

  const scrollToShare = () => {
    const target = document.getElementById("share-card");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      show("공유 버튼이 아래에 있어요");
    }
  };

  const save2 = async () => {
    setError(null);

    if (!configured) {
      setPromptOpen(true);
      return;
    }

    if (loading) return;

    if (!user) {
      // 로그인하고 돌아오면 이 사주를 그대로 저장할 수 있게 기억해 둡니다.
      rememberPendingSaju(birth);
      setPromptOpen(true);
      return;
    }

    setStatus("saving");
    const outcome = await saveToAccount({
      form: birth,
      result,
      summary: engine.summaryText(result),
      withReading: true,
    });

    if (!outcome.ok) {
      setError(outcome.message ?? "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setStatus("idle");
      return;
    }

    setStatus("saved");
    show("내 사주로 저장했어요. 다음부터는 입력 없이 바로 보여 드릴게요.");
  };

  const shareKakao = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const outcome = await shareAnywhere({
        title: "달서당 — 만세력 사주 풀이",
        description: "여덟 글자로 보는 내 사주와 오늘의 기운. 무료로 확인해 보세요.",
        link: shareLink(),
        buttonTitle: "내 사주도 보기",
      });
      show(SHARE_OUTCOME_TEXT[outcome]);
    } finally {
      setSharing(false);
    }
  };

  const label =
    status === "saving"
      ? "저장 중…"
      : saved
        ? "저장됨 ✓"
        : "내 사주에 저장";

  return (
    <>
      <div className="result-actions">
        <button
          className="btn btn--line btn--sm"
          type="button"
          onClick={() => void save2()}
          disabled={status === "saving" || saved || loading}
        >
          {label}
        </button>
        <button
          className="btn btn--line btn--sm"
          type="button"
          onClick={scrollToShare}
        >
          공유하기
        </button>
        <button
          className="btn btn--kakao btn--sm"
          type="button"
          onClick={() => void shareKakao()}
          disabled={sharing}
        >
          <span aria-hidden="true">💬</span>{" "}
          {sharing ? "여는 중…" : "카톡으로 공유"}
        </button>
      </div>

      {error ? (
        <p className="save-panel" role="alert" style={{ borderColor: "rgba(196,101,90,.3)" }}>
          {error}
        </p>
      ) : null}

      {promptOpen && !saved ? (
        <div className="save-panel">
          {!configured ? (
            <>
              <strong>로그인 기능은 준비 중이에요</strong>
              <p style={{ margin: "6px 0 0" }}>
                지금은 사주 풀이를 무료로 그대로 보실 수 있어요. 로그인·저장
                기능은 Supabase 연결 후 열립니다.
              </p>
              <div className="save-panel__row">
                <Link href="/login">준비 상황 보기 →</Link>
                <button
                  type="button"
                  className="link"
                  onClick={() => setPromptOpen(false)}
                >
                  닫기
                </button>
              </div>
            </>
          ) : (
            <>
              <strong>카카오로 로그인하면 이 사주를 그대로 저장해요</strong>
              <p style={{ margin: "6px 0 0" }}>
                로그인하고 돌아오면 방금 본 사주가 내 계정에 자동으로 저장돼요. 다음부터는
                생년월일을 넣지 않아도 바로 볼 수 있어요.
              </p>
              <div className="save-panel__row">
                <Link href={`/login?next=${encodeURIComponent(currentPath())}`}>
                  카카오로 로그인 →
                </Link>
                <button
                  type="button"
                  className="link"
                  onClick={() => setPromptOpen(false)}
                >
                  닫기
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {saved ? (
        <div className="save-panel">
          <span className="save-ok">
            <span aria-hidden="true">✓</span>{" "}
            {status === "saved" ? "내 사주로 저장했어요" : "내 사주로 저장되어 있어요"}
          </span>
          <p className="save-panel__note">
            로그인해 저장한 사주·풀이·궁합 보드는 마지막 저장일부터 <b>30일</b> 보관돼요.
            기간이 지나면 자동으로 지워지고 로그아웃됩니다.
          </p>
          <div className="save-panel__row">
            <Link href="/my">마이페이지에서 보기 →</Link>
          </div>
          <DeleteSavedData redirectTo="/saju?start=form" expiresLabel={saju?.retention?.expiresLabel} />
        </div>
      ) : null}
    </>
  );
}
