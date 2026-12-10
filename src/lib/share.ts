/**
 * 공유 헬퍼 — 카카오톡 바로 공유 + 웹 공유 시트 + 링크 복사 폴백.
 *
 * 카카오 JavaScript SDK 는 카카오 디벨로퍼스 앱의 "JavaScript 키"와
 * [앱 설정 > 플랫폼 > Web] 에 등록된 사이트 도메인으로 동작합니다.
 * 키가 없거나 SDK 가 막히면 조용히 웹 공유/링크 복사로 넘어갑니다.
 */

export const KAKAO_JS_KEY =
  (process.env.NEXT_PUBLIC_KAKAO_JS_KEY ?? "").trim() ||
  // 카카오 디벨로퍼스 "오늘의 사주"(앱 ID 1657585) JavaScript 키 — 브라우저에 공개되는 값이며
  // 카카오 콘솔에 등록한 도메인에서만 동작합니다. 다른 값을 쓰려면 환경변수로 덮어쓰세요.
  "20e9ba897f89b6663d16a42bea32ddbe";

/** 공유 카드 썸네일 (1200×630). 카카오는 절대 URL 만 받습니다. */
export const SHARE_IMAGE_PATH = "/assets/dalbit/og.jpg";

const SDK_SRC = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js";

interface KakaoNamespace {
  init: (key: string) => void;
  isInitialized: () => boolean;
  Share: {
    sendDefault: (settings: Record<string, unknown>) => void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoNamespace;
  }
}

let sdkPromise: Promise<KakaoNamespace | null> | null = null;

function initKakao(kakao: KakaoNamespace | undefined): KakaoNamespace | null {
  if (!kakao) return null;
  try {
    if (!kakao.isInitialized()) kakao.init(KAKAO_JS_KEY);
    // Kakao.Share 는 init 이후에 붙습니다.
    return kakao.Share ? kakao : null;
  } catch {
    return null;
  }
}

/** 카카오 SDK 를 필요할 때 한 번만 불러옵니다. */
export function loadKakaoSdk(): Promise<KakaoNamespace | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!KAKAO_JS_KEY) return Promise.resolve(null);

  const existing = initKakao(window.Kakao);
  if (existing) return Promise.resolve(existing);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise<KakaoNamespace | null>((resolve) => {
    const script = document.createElement("script");
    script.src = SDK_SRC;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve(initKakao(window.Kakao));
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return sdkPromise;
}

export function absoluteUrl(pathOrUrl: string): string {
  if (typeof window === "undefined") return pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${window.location.origin}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export interface ShareLink {
  /** 카드 제목 */
  title: string;
  /** 카드 설명 */
  description: string;
  /** 공유할 링크 (절대/상대 모두 가능) */
  link: string;
  /** 카드 버튼 문구 */
  buttonTitle?: string;
  /** 썸네일 (기본: 달서당 OG 이미지) */
  imagePath?: string;
}

/**
 * 카카오톡 공유 창을 엽니다.
 * 성공하면 true, SDK 가 없거나 실패하면 false (호출한 쪽이 폴백 처리).
 */
export async function shareToKakao(share: ShareLink): Promise<boolean> {
  const kakao = await loadKakaoSdk();
  if (!kakao) return false;

  const link = absoluteUrl(share.link);
  const imageUrl = absoluteUrl(share.imagePath ?? SHARE_IMAGE_PATH);
  const buttonTitle = share.buttonTitle ?? "달서당에서 보기";

  try {
    kakao.Share.sendDefault({
      objectType: "feed",
      content: {
        title: share.title,
        description: share.description,
        imageUrl,
        link: { mobileWebUrl: link, webUrl: link },
      },
      buttons: [
        { title: buttonTitle, link: { mobileWebUrl: link, webUrl: link } },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/** 브라우저 기본 공유 시트 (안드로이드에서는 카카오톡도 목록에 나옵니다). */
export async function shareViaWeb(share: ShareLink): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.share) return false;
  try {
    await navigator.share({
      title: share.title,
      text: share.description,
      url: absoluteUrl(share.link),
    });
    return true;
  } catch {
    return false;
  }
}

/** 클립보드 복사 (구형 브라우저 폴백 포함) */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 아래 폴백 */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export type ShareOutcome = "kakao" | "web" | "copied" | "failed";

/** 공유 결과를 사용자에게 알리는 문구 */
export const SHARE_OUTCOME_TEXT: Record<ShareOutcome, string> = {
  kakao: "카카오톡에서 보낼 친구를 골라 주세요.",
  web: "공유 창을 열었어요. 보낼 앱을 골라 주세요.",
  copied: "카카오 공유가 막혀 있어 링크를 복사했어요. 카톡에 붙여 넣어 주세요.",
  failed: "공유하지 못했어요. 주소창의 링크를 복사해 주세요.",
};

/**
 * 카카오톡 → 웹 공유 → 링크 복사 순서로 시도합니다.
 * 버튼 하나로 어디서든 "바로 공유"가 되도록 하는 공통 동선입니다.
 */
export async function shareAnywhere(share: ShareLink): Promise<ShareOutcome> {
  if (await shareToKakao(share)) return "kakao";
  if (await shareViaWeb(share)) return "web";
  if (await copyToClipboard(absoluteUrl(share.link))) return "copied";
  return "failed";
}
