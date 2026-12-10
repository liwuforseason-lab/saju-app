/**
 * 화면 사이 이동에 쓰는 브라우저 내 상태(sessionStorage).
 *
 * 주소(URL)에는 이름·생년월일·출생시간을 넣지 않습니다. 대신 같은 탭 안에서
 * 화면을 옮길 때만 sessionStorage에 잠시 담아 두고, 탭을 닫으면 사라집니다.
 * (주소창·공유 문구·접속 기록에 출생정보가 남지 않게 하기 위한 처리)
 */
import type { FormState } from "@/lib/form";
import type { NormalizedBirth } from "@/lib/validation";

const SAJU_KEY = "dalseodang:session-saju";
const BOARD_KEY = "dalseodang:session-board";
const GUNGHAP_KEY = "dalseodang:session-gunghap";
/** 하루 안에서만 복원합니다. */
const TTL_MS = 12 * 60 * 60 * 1000;

interface Stored<T> {
  at: number;
  value: T;
}

function read<T>(key: string): T | null {
  const entry = readEntry<T>(key);
  return entry ? entry.value : null;
}

function readEntry<T>(key: string): Stored<T> | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Stored<T>> | null;
    if (!parsed || typeof parsed.at !== "number" || !parsed.value) return null;
    if (Date.now() - parsed.at > TTL_MS) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    return parsed as Stored<T>;
  } catch {
    return null;
  }
}

function write<T>(key: string, value: T): void {
  try {
    const record: Stored<T> = { at: Date.now(), value };
    window.sessionStorage.setItem(key, JSON.stringify(record));
  } catch {
    /* 저장소를 쓸 수 없으면 이동만 하고 값은 넘기지 않습니다. */
  }
}

function clear(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    /* 무시 */
  }
}

/* ───────────────────────── 사주 입력/결과 ───────────────────────── */

export function saveSajuDraft(form: FormState): void {
  write<FormState>(SAJU_KEY, form);
}

/** 이 탭에서 방금 넘어왔거나, 새로고침·뒤로가기일 때만 초안을 돌려줍니다. */
export function readSajuDraft(freshMs = 60_000): FormState | null {
  const entry = readEntry<FormState>(SAJU_KEY);
  if (!entry) return null;
  if (isRestoreNavigation() || Date.now() - entry.at < freshMs) return entry.value;
  return null;
}

export function clearSajuDraft(): void {
  clear(SAJU_KEY);
}

/* ───────────────────────── 궁합 보드 ───────────────────────── */

export function saveBoardBirth(birth: NormalizedBirth): void {
  write<NormalizedBirth>(BOARD_KEY, birth);
}

export function readBoardBirth(freshMs = 60_000): NormalizedBirth | null {
  const entry = readEntry<NormalizedBirth>(BOARD_KEY);
  if (!entry) return null;
  // 이 탭에서 방금 넘어왔거나(버튼 클릭), 새로고침·뒤로가기일 때만 이어서 보여 줍니다.
  if (isRestoreNavigation() || Date.now() - entry.at < freshMs) return entry.value;
  return null;
}

export function saveGunghapForReport(pair: GunghapPair): void {
  write<GunghapPair>(GUNGHAP_KEY, pair);
}

export function readGunghapForReport(): GunghapPair | null {
  return read<GunghapPair>(GUNGHAP_KEY);
}

export function clearBoardBirth(): void {
  clear(BOARD_KEY);
}

/* ───────────────────────── 심화 궁합(두 사람) ───────────────────────── */

export interface GunghapPair {
  me: NormalizedBirth;
  partner: NormalizedBirth;
}

export function saveGunghapPair(pair: GunghapPair): void {
  write<GunghapPair>(GUNGHAP_KEY, pair);
}

export function readGunghapPair(): GunghapPair | null {
  return read<GunghapPair>(GUNGHAP_KEY);
}

export function clearGunghapPair(): void {
  clear(GUNGHAP_KEY);
}

/**
 * 새로고침·뒤로가기로 들어왔을 때만 브라우저 상태를 복원합니다.
 * 탭 메뉴로 새로 들어온 경우에는 인트로/입력 화면부터 시작합니다.
 */
export function isRestoreNavigation(): boolean {
  if (typeof window === "undefined" || !window.performance) return false;
  try {
    const entry = window.performance.getEntriesByType?.("navigation")?.[0] as
      | PerformanceNavigationTiming
      | undefined;
    const type = entry?.type ?? (window.performance as unknown as { navigation?: { type?: number } }).navigation?.type;
    return type === "reload" || type === "back_forward" || type === 1;
  } catch {
    return false;
  }
}
