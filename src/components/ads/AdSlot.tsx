"use client";

import { useEffect, useRef } from "react";
import {
  ADSENSE_CLIENT,
  ADSENSE_SLOT_BOTTOM,
  ADSENSE_SLOT_MIDDLE,
  ADSENSE_SLOT_TOP,
  showAdSlots,
} from "@/lib/env";

export type AdVariant = "top" | "middle" | "bottom";

interface AdSlotProps {
  variant: AdVariant;
  /** 화면 낭독기용 설명 */
  label?: string;
}

/**
 * 구글 애드센스 광고 슬롯.
 *
 * - NEXT_PUBLIC_ADSENSE_CLIENT(ca-pub-…) + 승인 완료 + 슬롯 ID → 지정 위치에 고정 광고
 * - 승인 완료 + 게시자 ID만 있고 슬롯 ID가 없으면 → 오토 광고(반응형) 자리
 * - 게시자 ID가 없거나 아직 승인 전이면 → **아무것도 그리지 않습니다**
 *   (승인 전 빈 AD 박스 금지 · 체크리스트 #19)
 *
 * 광고 단위 ID는 애드센스 > 광고 > 광고 단위별에서 만들고,
 * 만들지 않았다면 게시자 ID만 넣어도 오토 광고로 수익이 발생합니다.
 */
export default function AdSlot({ variant, label }: AdSlotProps) {
  const insRef = useRef<HTMLModElement | null>(null);

  const slot =
    variant === "top"
      ? ADSENSE_SLOT_TOP
      : variant === "bottom"
        ? ADSENSE_SLOT_BOTTOM
        : ADSENSE_SLOT_MIDDLE;

  const live = showAdSlots;

  useEffect(() => {
    if (!live) return;
    const element = insRef.current;
    if (!element) return;
    // StrictMode 재마운트·재렌더에서 같은 슬롯을 두 번 채우지 않습니다.
    if (element.getAttribute("data-adsbygoogle-status")) return;
    try {
      const target = window as unknown as { adsbygoogle?: unknown[] };
      target.adsbygoogle = target.adsbygoogle || [];
      target.adsbygoogle.push({});
    } catch {
      /* 광고 스크립트가 아직 없으면 다음 렌더에서 다시 시도합니다. */
    }
  }, [live]);

  // 게시자 ID가 없거나 승인 전이면 광고 영역 자체를 렌더링하지 않습니다.
  if (!live) return null;

  return (
    <div className="adsense" data-ad-slot={variant} aria-label={label ?? "광고"}>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block", width: "100%" }}
        data-ad-client={ADSENSE_CLIENT}
        {...(slot ? { "data-ad-slot": slot } : {})}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
