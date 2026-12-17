"use client";

import { useEffect, useRef, useState } from "react";
import {
  copyToClipboard,
  loadKakaoSdk,
  shareAnywhere,
  SHARE_OUTCOME_TEXT,
} from "@/lib/share";
import { saveShareImage, type ShareImageData } from "@/lib/share-image";

export type ShareActionKey = "kakao" | "link" | "image" | "text";

interface Props {
  /** 카카오·웹 공유 카드 제목 */
  title: string;
  description: string;
  /** 버튼을 누른 시점에 링크를 만듭니다. */
  getUrl: () => string | null | Promise<string | null>;
  buttonTitle?: string;
  imagePath?: string;
  /** '결과 글 복사'로 복사할 글 — 이름·생년월일이 들어가지 않은 문구를 넘기세요. */
  summaryText: string;
  /** '결과 이미지 저장'에 쓸 값 — 개인정보 없는 값만 넘깁니다. */
  image?: ShareImageData | null;
  emptyNote?: string;
  /** 토스트가 있는 화면이면 여기로 알림을 넘깁니다. */
  onNote?: (message: string) => void;
  /** 여는 버튼 문구 */
  label?: string;
  variant?: "primary" | "soft" | "line" | "kakao";
  size?: "sm" | "md";
  className?: string;
  /** 메뉴에 보여 줄 항목 (기본: 네 가지 전부) */
  actions?: ShareActionKey[];
  /** 버튼을 누르면 메뉴 대신 바로 실행할 항목 */
  align?: "left" | "right";
}

const ACTION_META: Record<ShareActionKey, { icon: string; label: string; sub: string }> = {
  kakao: { icon: "💬", label: "카카오톡 공유", sub: "친구에게 바로 보내기" },
  link: { icon: "🔗", label: "링크 복사", sub: "사이트 주소만 복사" },
  image: { icon: "🖼️", label: "결과 이미지 저장", sub: "PNG 카드로 저장" },
  text: { icon: "📝", label: "결과 글 복사", sub: "블로그·SNS에 붙여넣기" },
};

/**
 * 공유하기 — 흩어져 있던 카톡·링크·글 복사 버튼을 한 메뉴로 모았습니다.
 * 열면 [카카오톡 공유 / 링크 복사 / 결과 이미지 저장 / 결과 글 복사] 네 가지가 나옵니다.
 * 기존 카카오톡 공유(SDK → 웹 공유 → 링크 복사 폴백)는 그대로 동작합니다.
 */
export default function ShareMenu({
  title,
  description,
  getUrl,
  buttonTitle,
  imagePath,
  summaryText,
  image,
  emptyNote = "공유할 링크를 아직 만들지 못했어요. 잠시 후 다시 시도해 주세요.",
  onNote,
  label = "공유하기",
  variant = "line",
  size = "sm",
  className,
  actions = ["kakao", "link", "image", "text"],
  align = "left",
}: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<ShareActionKey | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // 버튼을 누르는 순간 바로 공유 창이 열리도록 SDK 를 미리 불러 둡니다.
  useEffect(() => {
    void loadKakaoSdk();
  }, []);

  // 바깥을 누르거나 Esc 를 누르면 닫습니다.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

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

  const run = async (key: ShareActionKey) => {
    if (busy) return;
    setBusy(key);
    setNote(null);
    try {
      if (key === "kakao") {
        const url = await resolve();
        if (!url) {
          tell(emptyNote);
          return;
        }
        const outcome = await shareAnywhere({ title, description, link: url, buttonTitle, imagePath });
        tell(SHARE_OUTCOME_TEXT[outcome]);
      } else if (key === "link") {
        const url = await resolve();
        if (!url) {
          tell(emptyNote);
          return;
        }
        const ok = await copyToClipboard(url);
        tell(
          ok
            ? "링크를 복사했어요. 카톡에 붙여 넣어 보세요!"
            : "복사에 실패했어요. 주소창의 링크를 복사해 주세요.",
        );
      } else if (key === "text") {
        const ok = await copyToClipboard(summaryText);
        tell(
          ok
            ? "결과 글을 복사했어요. 블로그·SNS에 붙여 넣어 보세요!"
            : "복사에 실패했어요. 길게 눌러 선택해 주세요.",
        );
      } else {
        if (!image) {
          tell("이미지로 담을 내용을 준비하지 못했어요.");
          return;
        }
        const ok = await saveShareImage(image);
        tell(
          ok
            ? "결과 이미지를 저장했어요. 사진첩·다운로드 폴더를 확인해 보세요."
            : "이미지를 저장하지 못했어요. 화면을 캡처해 주세요.",
        );
      }
    } finally {
      setBusy(null);
      setOpen(false);
    }
  };

  const triggerClass = [
    "btn",
    variant === "primary" ? "btn--primary" : variant === "kakao" ? "btn--kakao" : variant === "soft" ? "btn--soft" : "btn--line",
    size === "sm" ? "btn--sm" : "",
    "share-menu__trigger",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={`share-menu${open ? " is-open" : ""}${className ? ` ${className}` : ""}`}
      ref={rootRef}
    >
      <button
        className={triggerClass}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span aria-hidden="true">↗</span> {label}
      </button>

      {open ? (
        <div
          className={`share-menu__panel${align === "right" ? " share-menu__panel--right" : ""}`}
          role="menu"
          aria-label="공유 방법"
        >
          {actions.map((key) => {
            const meta = ACTION_META[key];
            return (
              <button
                key={key}
                type="button"
                role="menuitem"
                className="share-menu__item"
                onClick={() => void run(key)}
                disabled={busy !== null}
              >
                <span className="share-menu__icon" aria-hidden="true">
                  {meta.icon}
                </span>
                <span className="share-menu__text">
                  <b>{meta.label}</b>
                  <small>{busy === key ? "처리 중…" : meta.sub}</small>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {note && !onNote ? (
        <p className="share-note" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}
