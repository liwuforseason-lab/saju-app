"use client";

import { useEffect, useState } from "react";
import {
  copyToClipboard,
  loadKakaoSdk,
  shareAnywhere,
  type ShareOutcome,
} from "@/lib/share";

interface Props {
  title: string;
  description: string;
  /** 버튼을 누른 시점에 링크를 만듭니다. (저장이 필요하면 저장 후 링크) */
  getUrl: () => string | null | Promise<string | null>;
  kakaoLabel?: string;
  copyLabel?: string;
  buttonTitle?: string;
  imagePath?: string;
  /** 링크를 만들지 못했을 때 안내 문구 */
  emptyNote?: string;
  /** 토스트가 있는 화면이면 여기로 알림을 넘깁니다. 없으면 버튼 아래에 표시합니다. */
  onNote?: (message: string) => void;
  className?: string;
}

const OUTCOME_TEXT: Record<ShareOutcome, string> = {
  kakao: "카카오톡에서 보낼 친구를 골라 주세요.",
  web: "공유 창을 열었어요. 보낼 앱을 골라 주세요.",
  copied: "카카오 공유가 막혀 있어 링크를 복사했어요. 카톡에 붙여 넣어 주세요.",
  failed: "공유하지 못했어요. 주소창의 링크를 복사해 주세요.",
};

export default function ShareActions({
  title,
  description,
  getUrl,
  kakaoLabel = "카톡으로 공유하기",
  copyLabel = "링크 복사",
  buttonTitle,
  imagePath,
  emptyNote = "공유할 링크를 아직 만들지 못했어요. 잠시 후 다시 시도해 주세요.",
  onNote,
  className,
}: Props) {
  const [busy, setBusy] = useState<"kakao" | "copy" | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // 버튼을 누르는 순간 바로 공유 창이 열리도록 SDK 를 미리 불러 둡니다.
  useEffect(() => {
    void loadKakaoSdk();
  }, []);

  const tell = (message: string) => {
    setNote(message);
    onNote?.(message);
  };

  const resolve = async (): Promise<string | null> => {
    try {
      return await getUrl();
    } catch {
      return null;
    }
  };

  const onKakao = async () => {
    if (busy) return;
    setBusy("kakao");
    try {
      const url = await resolve();
      if (!url) {
        tell(emptyNote);
        return;
      }
      const outcome = await shareAnywhere({
        title,
        description,
        link: url,
        buttonTitle,
        imagePath,
      });
      tell(OUTCOME_TEXT[outcome]);
    } finally {
      setBusy(null);
    }
  };

  const onCopy = async () => {
    if (busy) return;
    setBusy("copy");
    try {
      const url = await resolve();
      if (!url) {
        tell(emptyNote);
        return;
      }
      const ok = await copyToClipboard(url);
      tell(ok ? "링크를 복사했어요. 카톡에 붙여 넣어 보세요!" : "복사에 실패했어요. 주소창의 링크를 복사해 주세요.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={className}>
      <div className="share-actions">
        <button
          className="btn btn--kakao"
          type="button"
          onClick={() => void onKakao()}
          disabled={busy !== null}
        >
          <span aria-hidden="true">💬</span>{" "}
          {busy === "kakao" ? "여는 중…" : kakaoLabel}
        </button>
        <button
          className="btn btn--soft"
          type="button"
          onClick={() => void onCopy()}
          disabled={busy !== null}
        >
          {busy === "copy" ? "복사 중…" : copyLabel}
        </button>
      </div>
      {note && !onNote ? (
        <p className="share-note" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}
