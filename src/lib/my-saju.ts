/**
 * "내 사주" 보관 헬퍼 (브라우저).
 *
 * - 로그인한 사용자의 기본 사주는 계정(user metadata + saju_profiles)에 저장됩니다.
 * - 비로그인 상태에서 [내 사주에 저장] 또는 [로그인]을 누르면, 로그인 후 돌아왔을 때
 *   방금 보던 사주를 자동으로 저장할 수 있도록 이 브라우저에 잠시 기억해 둡니다.
 *   (30분이 지나면 저절로 잊습니다. 다른 계정으로 로그인해도 남의 정보가 보이지 않도록
 *    서버는 로그인한 계정의 것만 돌려줍니다.)
 */
import type { FormState } from "@/lib/form";
import { rememberLocalRetention } from "@/lib/local-saju-data";

export interface MySajuRetention {
  days: number;
  savedAt: string | null;
  expiresAt: string | null;
  expiresLabel: string | null;
  daysLeft: number | null;
}

export type MySaju = FormState & { profileId?: string; retention?: MySajuRetention }; 

const PENDING_KEY = "dalseodang:pending-saju";
const PENDING_TTL_MS = 30 * 60 * 1000;
/** 내 사주가 저장·변경되면 화면 안의 컴포넌트에 알리는 이벤트 */
export const MY_SAJU_EVENT = "dalseodang:my-saju";

/** 생년월일이 같은 사람인지 */
export function sameBirth(
  a: Partial<FormState> | null | undefined,
  b: Partial<FormState> | null | undefined,
): boolean {
  if (!a || !b) return false;
  return (
    a.year === b.year &&
    a.month === b.month &&
    a.day === b.day &&
    (a.calendar ?? "solar") === (b.calendar ?? "solar") &&
    (a.calendar === "lunar" ? Boolean(a.leap) === Boolean(b.leap) : true) &&
    (a.timeIndex ?? -1) === (b.timeIndex ?? -1)
  );
}

function toFormState(value: unknown): MySaju | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const year = Number(row.year);
  const month = Number(row.month);
  const day = Number(row.day);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  const gender = row.gender === "m" ? "m" : row.gender === "f" ? "f" : "n";
  const timeIndexRaw = Number(row.timeIndex);
  return {
    name: typeof row.name === "string" ? row.name.slice(0, 12) : "",
    gender,
    calendar: row.calendar === "lunar" ? "lunar" : "solar",
    leap: row.calendar === "lunar" && row.leap === true,
    year,
    month,
    day,
    timeIndex: Number.isFinite(timeIndexRaw)
      ? Math.max(-1, Math.min(11, timeIndexRaw))
      : -1,
    profileId: typeof row.profileId === "string" ? row.profileId : undefined,
  };
}

let cache: Promise<MySaju | null> | null = null;

/** 로그인한 계정의 기본 사주. 비로그인이면 null (다른 사람 정보는 절대 오지 않음). */
export function loadMySaju(force = false): Promise<MySaju | null> {
  if (cache && !force) return cache;
  cache = (async () => {
    try {
      const response = await fetch("/api/my-saju", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) return null;
      const data = (await response.json()) as {
        saju?: unknown;
        retention?: MySajuRetention;
      };
      const parsed = toFormState(data?.saju);
      if (parsed && data?.retention) parsed.retention = data.retention;
      rememberLocalRetention(data?.retention?.expiresAt);
      return parsed;
    } catch {
      return null;
    }
  })();
  return cache;
}

/** 계정 사본을 새로 읽습니다(저장 직후 등). */
export function refreshMySaju(): Promise<MySaju | null> {
  return loadMySaju(true);
}

export interface SaveMySajuPayload {
  form: FormState;
  result?: unknown;
  summary?: string;
  /** 결과 화면에서 저장할 때만 true — 마이페이지 '저장한 풀이'에도 남깁니다. */
  withReading?: boolean;
}

export interface SaveMySajuResult {
  ok: boolean;
  saju: MySaju | null;
  message?: string;
}

/** 내 사주로 저장(있으면 갱신)합니다. */
export async function saveMySaju({
  form,
  result,
  summary,
  withReading,
}: SaveMySajuPayload): Promise<SaveMySajuResult> {
  try {
    const response = await fetch("/api/my-saju", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        input: {
          name: form.name,
          gender: form.gender,
          calendar: form.calendar,
          leap: form.leap,
          year: form.year,
          month: form.month,
          day: form.day,
          timeIndex: form.timeIndex,
        },
        result,
        summary,
        withReading: Boolean(withReading && result),
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | { saju?: unknown; message?: string }
      | null;

    if (!response.ok) {
      return {
        ok: false,
        saju: null,
        message: data?.message ?? "저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
      };
    }

    const saved = toFormState(data?.saju);
    rememberLocalRetention(
      (data as { retention?: { expiresAt?: string | null } } | null)?.retention?.expiresAt,
    );
    cache = Promise.resolve(saved);
    if (typeof window !== "undefined") {
      // 같은 화면의 다른 컴포넌트(저장 버튼·칩 등)도 바로 맞춰 집니다.
      window.dispatchEvent(new CustomEvent(MY_SAJU_EVENT, { detail: saved }));
    }
    return { ok: true, saju: saved };
  } catch {
    return {
      ok: false,
      saju: null,
      message: "네트워크 문제로 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
    };
  }
}

/* ------------------------------------------------------------------ 로그인 전 기억 */

interface PendingRecord {
  form: FormState;
  at: number;
}

/** 로그인 전에 보던 사주를 잠시 기억합니다. */
export function rememberPendingSaju(form: FormState): void {
  try {
    const record: PendingRecord = {
      at: Date.now(),
      form: {
        name: form.name,
        gender: form.gender,
        calendar: form.calendar,
        leap: form.leap,
        year: form.year,
        month: form.month,
        day: form.day,
        timeIndex: form.timeIndex,
      },
    };
    window.localStorage.setItem(PENDING_KEY, JSON.stringify(record));
  } catch {
    /* 저장소를 쓸 수 없으면 로그인 후 자동 저장만 건너뜁니다. */
  }
}

/** 기억해 둔 사주(아직 지우지 않음). 없거나 오래됐으면 null. */
export function peekPendingSaju(): FormState | null {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingRecord> | null;
    if (!parsed || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > PENDING_TTL_MS) {
      window.localStorage.removeItem(PENDING_KEY);
      return null;
    }
    return toFormState(parsed.form);
  } catch {
    return null;
  }
}

export function clearPendingSaju(): void {
  try {
    window.localStorage.removeItem(PENDING_KEY);
  } catch {
    /* 무시 */
  }
}
