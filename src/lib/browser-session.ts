/**
 * 화면 사이 이동에 쓰는 브라우저 내 상태(sessionStorage).
 *
 * 주소(URL)에는 이름·생년월일·출생시간을 넣지 않습니다. 대신 같은 탭 안에서
 * 화면을 옮길 때만 sessionStorage에 담아 두고, 탭을 닫으면 사라집니다.
 * (주소창·공유 문구·접속 기록에 출생정보가 남지 않게 하기 위한 처리)
 *
 * 2026-12 1차 개발: 입력값을 한 곳(`dalseodang:saju-input`)에 모아
 * `/saju` · `/today` · `/board` · `/report/*` 가 같은 값을 나눠 쓰도록 했습니다.
 * 예전에는 '60초 안에 넘어왔을 때'만 이어져서, 잠깐 다른 화면을 보고 돌아오면
 * 입력이 비어 있었습니다.
 */
import type { FormState } from "@/lib/form";
import type { NormalizedBirth } from "@/lib/validation";

/** 사주 입력 한 벌(모든 사주 화면이 공유) */
const INPUT_KEY = "dalseodang:saju-input";
/** 1차 개발 이전에 쓰던 키 — 값이 남아 있으면 새 키로 옮겨 옵니다. */
const LEGACY_SAJU_KEY = "dalseodang:session-saju";
const BOARD_KEY = "dalseodang:session-board";
const GUNGHAP_KEY = "dalseodang:session-gunghap";
/** 같은 탭을 하루 넘게 열어 두는 경우까지만 기억합니다. */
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

/* ─────────────────── 사주 입력 (모든 사주 화면 공용) ─────────────────── */

/** 생년월일을 채웠는지 (연·월·일이 모두 있는지) */
export function isBirthComplete(value: Partial<FormState> | null | undefined): boolean {
  if (!value) return false;
  return Number(value.year) > 0 && Number(value.month) > 0 && Number(value.day) > 0;
}

/**
 * 입력한 사주를 이 탭에 기억합니다. (`/saju`·`/today`·`/board`·`/report` 공통)
 * 값이 바뀔 때마다 덮어쓰고, 탭을 닫으면 함께 사라집니다.
 */
export function saveSajuInput(form: Partial<FormState>): void {
  if (!isBirthComplete(form)) return;
  write<FormState>(INPUT_KEY, {
    name: (form.name ?? "").slice(0, 12),
    gender: form.gender ?? "n",
    calendar: form.calendar === "lunar" ? "lunar" : "solar",
    leap: form.calendar === "lunar" ? Boolean(form.leap) : false,
    year: Number(form.year),
    month: Number(form.month),
    day: Number(form.day),
    timeIndex:
      typeof form.timeIndex === "number" && form.timeIndex >= 0
        ? Math.min(11, form.timeIndex)
        : -1,
  });
}

/**
 * 이 탭에 남아 있는 사주 입력. 언제 들어왔든(같은 탭 안이면) 돌려줍니다.
 * 화면 이동으로 입력이 초기화되지 않게 하는 값입니다.
 */
export function readSajuInput(): FormState | null {
  const entry = readEntry<FormState>(INPUT_KEY);
  if (entry) return entry.value;
  // 예전 키에 남은 값이 있으면 한 번 옮겨 옵니다.
  const legacy = readEntry<FormState>(LEGACY_SAJU_KEY);
  if (legacy && isBirthComplete(legacy.value)) {
    write<FormState>(INPUT_KEY, legacy.value);
    clear(LEGACY_SAJU_KEY);
    return legacy.value;
  }
  return null;
}

export function clearSajuInput(): void {
  clear(INPUT_KEY);
  clear(LEGACY_SAJU_KEY);
}

/* ───────────────────────── 사주 입력/결과 (호환) ───────────────────────── */

export function saveSajuDraft(form: FormState): void {
  saveSajuInput(form);
}

/**
 * 새로고침·뒤로가기·방금 넘어온 이동처럼 '보던 결과를 그대로 이어 볼' 때만
 * 입력을 돌려줍니다. (그 밖에는 입력 칸만 채우고 인트로부터 시작)
 */
export function readSajuDraft(freshMs = 60_000): FormState | null {
  const entry = readEntry<FormState>(INPUT_KEY) ?? readEntry<FormState>(LEGACY_SAJU_KEY);
  if (!entry) return null;
  if (isRestoreNavigation() || Date.now() - entry.at < freshMs) return entry.value;
  return null;
}

export function clearSajuDraft(): void {
  clearSajuInput();
}

/* ───────────────────────── 궁합 보드 ───────────────────────── */

export function saveBoardBirth(birth: NormalizedBirth): void {
  write<NormalizedBirth>(BOARD_KEY, birth);
  // 보드에서 넣은 내 사주도 사주 화면들이 함께 씁니다.
  saveSajuInput(birth);
}

/** 새로고침·뒤로가기·방금 넘어온 이동일 때만 이어서 보여 줍니다. */
export function readBoardBirth(freshMs = 60_000): NormalizedBirth | null {
  const entry = readEntry<NormalizedBirth>(BOARD_KEY);
  if (!entry) return null;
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
