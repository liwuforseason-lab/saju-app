/**
 * 브라우저에 남는 사주 관련 값 정리 (지시서 v2 · 30일 보관/즉시 삭제).
 *
 * 서버 저장을 지울 때 이 브라우저에 남은 입력값·보드 초안·오늘운세 확인 표시도
 * 함께 지웁니다. 접두사 규칙으로 모아 지우고, 남은 개수를 돌려줍니다.
 * (로그인 세션 쿠키는 Supabase signOut 이 지웁니다)
 */
const PREFIXES = ["dalseodang:", "saju-board:", "saju-today:"];
/** 로그인 저장의 만료 시각을 브라우저에도 기억해, 세션이 없어도 30일 뒤 로컬 저장을 지웁니다. */
export const RETENTION_KEY = "dalseodang:retention-expires";
const EXACT = ["saju-report-form"];

function shouldRemove(key: string): boolean {
  return PREFIXES.some((prefix) => key.startsWith(prefix)) || EXACT.includes(key);
}

export function clearStoredSajuData(): number {
  let removed = 0;

  try {
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && shouldRemove(key)) keys.push(key);
    }
    keys.forEach((key) => {
      window.localStorage.removeItem(key);
      removed += 1;
    });
  } catch {
    /* 저장소를 쓸 수 없으면 넘어갑니다. */
  }

  try {
    const keys: string[] = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key && shouldRemove(key)) keys.push(key);
    }
    keys.forEach((key) => {
      window.sessionStorage.removeItem(key);
      removed += 1;
    });
  } catch {
    /* 무시 */
  }

  return removed;
}

/** 저장·로그인 응답의 만료 시각을 브라우저에 기억합니다. */
export function rememberLocalRetention(expiresAt: string | null | undefined): void {
  if (!expiresAt) return;
  const time = Date.parse(expiresAt);
  if (!Number.isFinite(time) || time <= Date.now()) return;
  try {
    window.localStorage.setItem(RETENTION_KEY, new Date(time).toISOString());
  } catch {
    /* 저장소를 쓸 수 없으면 넘어갑니다. */
  }
}

/**
 * 세션 쿠키가 이미 사라진 뒤에도, 브라우저에 기억해 둔 만료 시각이 지났으면
 * 이 브라우저에 남은 사주 입력·보드 초안을 지웁니다.
 */
export function clearExpiredLocalData(): number {
  try {
    const raw = window.localStorage.getItem(RETENTION_KEY);
    if (!raw) return 0;
    const time = Date.parse(raw);
    if (!Number.isFinite(time) || time > Date.now()) return 0;
    return clearStoredSajuData();
  } catch {
    return 0;
  }
}

/** metadata 의 30일 보관 만료 시각 (없으면 null) */
export function retentionExpiryFromMetadata(metadata: unknown): number | null {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as Record<string, unknown>).my_saju_expires_at;
  if (typeof value !== "string" || !value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/** 남은 일수(올림). 기준이 없으면 null */
export function retentionDaysLeft(metadata: unknown): number | null {
  const expiry = retentionExpiryFromMetadata(metadata);
  if (expiry === null) return null;
  return Math.max(0, Math.ceil((expiry - Date.now()) / (24 * 60 * 60 * 1000)));
}
