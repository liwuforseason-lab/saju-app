/**
 * 환경변수 접근 지점.
 * - NEXT_PUBLIC_* 값은 빌드 시점에 인라인되므로 브라우저에서도 안전하게 읽을 수 있습니다.
 * - SUPABASE_SERVICE_ROLE_KEY 는 여기(NEXT_PUBLIC_ 없는 이름)에서만 읽고,
 *   실제 사용은 서버 전용 모듈(lib/supabase/admin.ts)에서만 합니다.
 *
 * 수익화 구조: 구글 애드센스(광고) + 쿠팡 파트너스(제휴).
 * 애드센스는 NEXT_PUBLIC_ADSENSE_CLIENT(ca-pub-…)만 넣어도 오토 광고가 붙고,
 * 광고 단위를 만들었다면 슬롯 ID를 함께 넣으면 지정 위치에 정확히 붙습니다.
 */

const read = (value: string | undefined): string => (value ?? "").trim();

export const SUPABASE_URL = read(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = read(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const SITE_URL =
  read(process.env.NEXT_PUBLIC_SITE_URL) || "https://saju-app-two-psi.vercel.app";

/**
 * 카카오 OIDC 로그인용 서버 전용 값.
 * 사주 저장·궁합 보드 저장을 원할 때만 필요합니다(없어도 무료 풀이는 모두 동작).
 */
export const KAKAO_REST_API_KEY = read(process.env.KAKAO_REST_API_KEY);
export const KAKAO_CLIENT_SECRET = read(process.env.KAKAO_CLIENT_SECRET);

/** ── 구글 애드센스 ───────────────────────────────────────────── */
/** 게시자 ID. 예: ca-pub-1234567890123456 */
export const ADSENSE_CLIENT = read(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
/** 광고 단위 슬롯 ID (선택). 넣으면 지정 위치에 고정 광고가 붙습니다. */
export const ADSENSE_SLOT_TOP = read(process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP);
export const ADSENSE_SLOT_MIDDLE = read(process.env.NEXT_PUBLIC_ADSENSE_SLOT_MIDDLE);
export const ADSENSE_SLOT_BOTTOM = read(process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM);

/** 광고가 실제로 붙는 상태인지 (게시자 ID만 있어도 오토 광고 가능) */
export const isAdsenseReady = Boolean(ADSENSE_CLIENT);

/**
 * 구글 Search Console 소유 확인용 HTML 메타태그 값.
 * 예: "abc123..." (Search Console이 주는 content 값만 넣으면 됩니다)
 * 비어 있으면 메타태그를 출력하지 않습니다.
 */
export const GSC_VERIFICATION = read(process.env.NEXT_PUBLIC_GSC_VERIFICATION);

/** ── 쿠팡 파트너스 ───────────────────────────────────────────── */
export const COUPANG_PARTNER_ID =
  read(process.env.NEXT_PUBLIC_COUPANG_PARTNER_ID) || "AF6829761";

/** 운영 문의 메일 (약관·개인정보처리방침 표시용) */
export const CONTACT_EMAIL =
  read(process.env.NEXT_PUBLIC_CONTACT_EMAIL) || "liwu.for.season@gmail.com";

/** 약관·방침에 표시하는 운영 주체 이름 */
export const OPERATOR_NAME = "달서당 운영팀";

/** Supabase URL·anon key 가 모두 있을 때만 로그인/저장 기능을 켭니다. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** 카카오 OIDC 로그인이 준비되었는지(서버 키 포함). */
export const isKakaoLoginReady = Boolean(
  isSupabaseConfigured && KAKAO_REST_API_KEY && KAKAO_CLIENT_SECRET,
);

/** 로그인 안내 문구. */
export const SUPABASE_SETUP_HINT =
  "사주 저장과 궁합 보드는 카카오 로그인 후 사용할 수 있어요. " +
  "로그인하지 않아도 모든 풀이는 무료로 보실 수 있습니다.";
