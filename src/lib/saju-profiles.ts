/**
 * 다중 사주 프로필 — 저장·불러오기 (브라우저 + 계정).
 *
 * 지시서 3차(saju 7~9장) 규칙
 *  - 여러 사람의 사주(이름·관계 태그·생년월일·출생시간·성별·양/음력)를 저장·수정·삭제·전환.
 *  - 로그인하지 않았으면 **이 브라우저(localStorage)** 에만 저장하고, 저장한 날부터
 *    30일이 지나면 스스로 지웁니다. 화면의 [저장 삭제]는 `dalseodang:` 접두사 규칙으로
 *    이 값도 함께 지웁니다(`lib/local-saju-data.ts`).
 *  - 로그인했으면 계정의 DB(`/api/profiles`)에 저장합니다. 서버는 로그인한 본인 행만
 *    돌려주고(RLS · user_id 조건), 다른 사람 행은 절대 내려가지 않습니다.
 *  - 브라우저에는 생년월일을 계정에도 똑같이 복제해 두지 않습니다(중복 보관 방지).
 *    계정 프로필의 '연인' 같은 세부 태그만 id→태그 표시용으로 이 브라우저에 남깁니다.
 */
import type { SajuInput } from "@/lib/saju/types";
import type { FormState } from "@/lib/form";

/** 화면에 보이는 관계 태그 */
export type ProfileTag = "self" | "lover" | "family" | "friend" | "other";

export const PROFILE_TAGS: { value: ProfileTag; label: string; emoji: string }[] = [
  { value: "self", label: "본인", emoji: "🌙" },
  { value: "lover", label: "연인", emoji: "💗" },
  { value: "family", label: "가족", emoji: "🏡" },
  { value: "friend", label: "친구", emoji: "🤝" },
  { value: "other", label: "기타", emoji: "✦" },
];

export function tagLabel(tag: ProfileTag): string {
  return PROFILE_TAGS.find((item) => item.value === tag)?.label ?? "기타";
}

export function tagEmoji(tag: ProfileTag): string {
  return PROFILE_TAGS.find((item) => item.value === tag)?.emoji ?? "✦";
}

/** 한 사람의 사주 프로필 */
export interface SajuProfile {
  id: string;
  name: string;
  relation: ProfileTag;
  gender: SajuInput["gender"];
  calendar: SajuInput["calendar"];
  leap: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex: number;
  /** 저장한 시각 (ISO) */
  savedAt: string;
  /** 자동 삭제 시각 (ISO) — 저장한 날 + 30일 */
  expiresAt: string;
  /** 남은 일수(올림) */
  daysLeft: number;
  source: "local" | "account";
}

export interface ProfileInput {
  name: string;
  relation: ProfileTag;
  gender: SajuInput["gender"];
  calendar: SajuInput["calendar"];
  leap: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex: number;
}

/** 비로그인 저장도 로그인 저장과 같은 30일 보관 규칙을 씁니다. */
export const LOCAL_RETENTION_DAYS = 30;
const LOCAL_RETENTION_MS = LOCAL_RETENTION_DAYS * 24 * 60 * 60 * 1000;
/** 한 브라우저에 저장할 수 있는 사람 수 (가족·친구까지 넉넉하게) */
export const PROFILE_MAX = 12;

const PROFILES_KEY = "dalseodang:profiles";
const ACTIVE_KEY = "dalseodang:active-profile";
const TAG_OVERLAY_KEY = "dalseodang:profile-tags";

/** 프로필이 저장·삭제·전환되면 화면 안의 컴포넌트에 알리는 이벤트 */
export const PROFILES_EVENT = "dalseodang:profiles-changed";

/* ------------------------------------------------------------------ 기본값 정리 */

export function emptyProfileInput(relation: ProfileTag = "self"): ProfileInput {
  return {
    name: "",
    relation,
    gender: "n",
    calendar: "solar",
    leap: false,
    year: 0,
    month: 0,
    day: 0,
    timeIndex: -1,
  };
}

/** 입력값을 저장 가능한 모양으로 다듬습니다. (연·월·일이 없으면 null) */
export function normalizeProfileInput(value: Partial<ProfileInput>): ProfileInput | null {
  const year = Number(value.year);
  const month = Number(value.month);
  const day = Number(value.day);
  if (!Number.isFinite(year) || year < 1900 || year > 2035) return null;
  if (!Number.isFinite(month) || month < 1 || month > 12) return null;
  if (!Number.isFinite(day) || day < 1 || day > 31) return null;

  const calendar: SajuInput["calendar"] = value.calendar === "lunar" ? "lunar" : "solar";
  const gender: SajuInput["gender"] =
    value.gender === "m" ? "m" : value.gender === "f" ? "f" : "n";
  const relation: ProfileTag =
    value.relation === "lover" ||
    value.relation === "family" ||
    value.relation === "friend" ||
    value.relation === "other"
      ? value.relation
      : "self";
  const timeRaw = Number(value.timeIndex);

  return {
    name: (value.name ?? "").trim().slice(0, 12),
    relation,
    gender,
    calendar,
    leap: calendar === "lunar" && value.leap === true,
    year,
    month,
    day,
    timeIndex: Number.isFinite(timeRaw) ? Math.max(-1, Math.min(11, timeRaw)) : -1,
  };
}

/** 프로필 → 입력 폼 값 (`/saju`·`/today`·궁합 화면이 그대로 받습니다) */
export function profileToForm(profile: SajuProfile): FormState {
  return {
    name: profile.name,
    gender: profile.gender,
    calendar: profile.calendar,
    leap: profile.leap,
    year: profile.year,
    month: profile.month,
    day: profile.day,
    timeIndex: profile.timeIndex,
  };
}

/** 같은 사람인지 비교할 때 쓰는 생년월일 키 */
export function profileBirthKey(profile: {
  calendar: string;
  leap: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex: number;
  gender: string;
}): string {
  return [
    profile.calendar,
    profile.leap ? "leap" : "",
    profile.year,
    profile.month,
    profile.day,
    profile.timeIndex,
    profile.gender,
  ].join("|");
}

/* ------------------------------------------------------------------ 로컬 저장 */

interface LocalRecord extends ProfileInput {
  id: string;
  savedAt: number;
}

interface LocalStore {
  v: 1;
  items: LocalRecord[];
}

function localAvailable(): boolean {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function readStore(): LocalStore {
  if (!localAvailable()) return { v: 1, items: [] };
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    if (!raw) return { v: 1, items: [] };
    const parsed = JSON.parse(raw) as Partial<LocalStore> | null;
    if (!parsed || !Array.isArray(parsed.items)) return { v: 1, items: [] };
    const items: LocalRecord[] = [];
    for (const entry of parsed.items) {
      const record = entry as Partial<LocalRecord> | null;
      if (!record || typeof record.id !== "string") continue;
      const normalized = normalizeProfileInput(record);
      const savedAt = Number(record.savedAt);
      if (!normalized || !Number.isFinite(savedAt)) continue;
      items.push({ ...normalized, id: record.id, savedAt });
    }
    return { v: 1, items };
  } catch {
    return { v: 1, items: [] };
  }
}

function writeStore(store: LocalStore): void {
  if (!localAvailable()) return;
  try {
    if (store.items.length === 0) {
      window.localStorage.removeItem(PROFILES_KEY);
      return;
    }
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(store));
  } catch {
    /* 저장소를 쓸 수 없으면 화면 상태만 유지합니다. */
  }
}

function toProfile(record: LocalRecord): SajuProfile {
  const expiresAt = record.savedAt + LOCAL_RETENTION_MS;
  return {
    ...record,
    savedAt: new Date(record.savedAt).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(),
    daysLeft: Math.max(0, Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000))),
    source: "local",
  };
}

/**
 * 30일이 지난 로컬 프로필을 지웁니다.
 * 모든 페이지에서 한 번씩 불러(스케줄러·가드) 지워지지 않은 값이 남지 않게 합니다.
 * @returns 지운 개수
 */
export function pruneLocalProfiles(): number {
  if (!localAvailable()) return 0;
  const store = readStore();
  const now = Date.now();
  const alive = store.items.filter((item) => item.savedAt + LOCAL_RETENTION_MS > now);
  const removed = store.items.length - alive.length;
  if (removed > 0) writeStore({ v: 1, items: alive });
  return removed;
}

/** 이 브라우저에 저장된 프로필 (만료분은 지우고 돌려줍니다) */
export function readLocalProfiles(): SajuProfile[] {
  pruneLocalProfiles();
  return readStore()
    .items.slice()
    .sort((a, b) => b.savedAt - a.savedAt)
    .map(toProfile);
}

function newLocalId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return `local-${crypto.randomUUID()}`;
    }
  } catch {
    /* 아래 fallback */
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 프로필 저장(같은 id 가 있으면 수정). 브라우저 저장은 30일이 다시 시작됩니다. */
export function saveLocalProfile(
  input: ProfileInput,
  id?: string,
): { ok: boolean; profiles: SajuProfile[]; message?: string; id?: string } {
  const normalized = normalizeProfileInput(input);
  if (!normalized) {
    return { ok: false, profiles: readLocalProfiles(), message: "생년월일을 다시 확인해 주세요." };
  }

  const store = readStore();
  const now = Date.now();
  const existing = id ? store.items.find((item) => item.id === id) : undefined;

  if (!existing && store.items.length >= PROFILE_MAX) {
    return {
      ok: false,
      profiles: readLocalProfiles(),
      message: `이 브라우저에는 ${PROFILE_MAX}명까지 저장할 수 있어요. 쓰지 않는 프로필을 지우고 다시 저장해 주세요.`,
    };
  }

  let savedId = existing?.id ?? "";
  if (existing) {
    savedId = existing.id;
    store.items = store.items.map((item) =>
      item.id === existing.id ? { ...normalized, id: item.id, savedAt: now } : item,
    );
  } else {
    savedId = newLocalId();
    store.items = [{ ...normalized, id: savedId, savedAt: now }, ...store.items];
  }

  // 본인 프로필은 하나만: 다른 '본인' 프로필은 기타로 내립니다.
  if (normalized.relation === "self") {
    store.items = store.items.map((item) =>
      item.id !== savedId && item.relation === "self" ? { ...item, relation: "other" } : item,
    );
  }

  writeStore(store);
  // 방금 저장한 프로필을 바로 쓸 수 있게 선택해 둡니다.
  setActiveProfileId(savedId);
  emitProfilesChanged();
  return { ok: true, profiles: readLocalProfiles(), id: savedId };
}

export function deleteLocalProfile(id: string): SajuProfile[] {
  const store = readStore();
  store.items = store.items.filter((item) => item.id !== id);
  writeStore(store);
  if (getActiveProfileId() === id) setActiveProfileId(null);
  emitProfilesChanged();
  return readLocalProfiles();
}

/** 이 브라우저에 저장한 프로필을 모두 지웁니다(로그아웃 상태의 [저장 삭제]). */
export function clearLocalProfiles(): number {
  if (!localAvailable()) return 0;
  const count = readStore().items.length;
  try {
    window.localStorage.removeItem(PROFILES_KEY);
    window.localStorage.removeItem(ACTIVE_KEY);
    window.localStorage.removeItem(TAG_OVERLAY_KEY);
  } catch {
    /* 무시 */
  }
  emitProfilesChanged();
  return count;
}

/* ------------------------------------------------------------------ 선택(활성) 프로필 */

export function getActiveProfileId(): string | null {
  if (!localAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function setActiveProfileId(id: string | null): void {
  if (!localAvailable()) return;
  try {
    if (!id) window.localStorage.removeItem(ACTIVE_KEY);
    else window.localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    /* 무시 */
  }
}

/** 목록에서 지금 쓸 프로필을 고릅니다. (선택한 것 → 본인 → 가장 최근) */
export function pickActiveProfile(
  profiles: SajuProfile[],
  activeId?: string | null,
): SajuProfile | null {
  if (profiles.length === 0) return null;
  const wanted = activeId === undefined ? getActiveProfileId() : activeId;
  const selected = wanted ? profiles.find((profile) => profile.id === wanted) : undefined;
  if (selected) return selected;
  return profiles.find((profile) => profile.relation === "self") ?? profiles[0];
}

/** '내 사주'에 해당하는 프로필 (본인 태그 우선) */
export function pickPersonalProfile(profiles: SajuProfile[]): SajuProfile | null {
  return profiles.find((profile) => profile.relation === "self") ?? null;
}

/* ------------------------------------------------------------------ 이벤트 */

export function emitProfilesChanged(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(PROFILES_EVENT));
  } catch {
    /* 무시 */
  }
}

/* ------------------------------------------------------------------ 계정(DB) 태그 표시용 */

/**
 * 계정에 저장된 프로필의 세부 태그(연인 등)를 이 브라우저에 기억합니다.
 * DB 의 relation 은 'self/family/friend/other' 네 가지라, '연인'은 'other'로 저장되고
 * 화면 표시만 이 표에서 되살립니다. (개인 식별 정보가 아닌 id→태그 표시일 뿐입니다)
 */
export function rememberAccountTag(profileId: string, tag: ProfileTag): void {
  if (!localAvailable() || !profileId) return;
  try {
    const raw = window.localStorage.getItem(TAG_OVERLAY_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, string>;
    map[profileId] = tag;
    window.localStorage.setItem(TAG_OVERLAY_KEY, JSON.stringify(map));
  } catch {
    /* 무시 */
  }
}

export function readAccountTag(profileId: string): ProfileTag | null {
  if (!localAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(TAG_OVERLAY_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, unknown>;
    const value = map[profileId];
    if (value === "self" || value === "lover" || value === "family" || value === "friend" || value === "other") {
      return value;
    }
  } catch {
    /* 무시 */
  }
  return null;
}

export function forgetAccountTag(profileId: string): void {
  if (!localAvailable()) return;
  try {
    const raw = window.localStorage.getItem(TAG_OVERLAY_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, unknown>;
    delete map[profileId];
    window.localStorage.setItem(TAG_OVERLAY_KEY, JSON.stringify(map));
  } catch {
    /* 무시 */
  }
}

/** DB relation ↔ 화면 태그 */
export function relationToDb(tag: ProfileTag): "self" | "lover" | "family" | "friend" | "other" {
  return tag;
}

export function relationFromDb(value: unknown): ProfileTag {
  if (value === "self" || value === "family" || value === "friend" || value === "lover") return value;
  return "other";
}

/* ------------------------------------------------------------------ 프로필 → 알림 문구용 */

/** 오늘의 운세 요약에 쓰는 한 줄 (이름이 있으면 붙여 줍니다) */
export function profileDisplayName(profile: SajuProfile | null, fallback = "내"): string {
  const name = profile?.name?.trim();
  return name ? `${name} 님` : fallback;
}
