import { COUPANG_PARTNER_ID } from "@/lib/env";
import type { Element } from "@/lib/saju/types";

/**
 * 공정거래위원회가 요구하는 쿠팡 파트너스 고지 문구.
 * 지시서 v2 3-5의 정확한 문구를 그대로 씁니다. (상품보다 앞에 표시)
 */
export const COUPANG_DISCLOSURE =
  "이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

/** 검색 결과 페이지로 이동할 때 쓰는 버튼 문구 */
export const COUPANG_SEARCH_LABEL = "쿠팡에서 관련 상품 검색";

/**
 * 개운템 링크.
 * - 엔진의 COUPANG_LINK_MAP 에 직접 만든 단축 링크가 있으면 그 링크를 우선 사용합니다.
 * - 없으면 쿠팡 검색 링크에 파트너스 추적 ID(lptag)와 subId 를 붙여 만듭니다.
 *   (지금은 모든 링크가 검색 링크이므로 표시 문구도 '쿠팡에서 관련 상품 검색'으로 맞춥니다.)
 */
export function coupangItemUrl(
  elem: Element,
  index: number,
  query: string,
  linkMap?: Record<string, string>,
): string {
  const custom = linkMap?.[`${elem}_${index}`];
  if (custom) return custom;

  const params = new URLSearchParams({
    q: query,
    lptag: COUPANG_PARTNER_ID,
    subId: `saju_${elem}_${index + 1}`,
  });
  return `https://www.coupang.com/np/search?${params.toString()}`;
}

/** 표시 이름과 목적지가 어긋나지 않도록, 링크 종류에 맞는 문구를 고릅니다. */
export function coupangLinkLabel(url: string): string {
  return url.includes("/np/search") ? COUPANG_SEARCH_LABEL : "쿠팡에서 보기";
}

/** 제휴 링크에 항상 붙여야 하는 rel 값 */
export const COUPANG_REL = "noopener noreferrer sponsored";
