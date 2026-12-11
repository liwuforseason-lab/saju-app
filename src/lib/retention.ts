import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * 로그인 저장의 보관 정책.
 *
 * 무아 님이 확정한 규칙 (2026-12-11):
 *  - 로그인해 저장한 사주·풀이·궁합 보드는 마지막 저장(또는 로그인) 시각부터 30일 보관.
 *  - 30일이 지나면 서버 데이터와 브라우저 저장을 지우고 로그아웃 처리.
 *  - 사용자가 '저장 삭제'를 누르면 즉시 같은 삭제가 이뤄짐.
 *
 * 만료 시각은 auth 사용자 metadata 에 둡니다. (모든 API 가 로그인 확인 때 이미 읽는
 * 값이라 추가 조회 없이 검사할 수 있습니다.) 실제 삭제는 ① API 진입 시
 * ② 매일 도는 /api/cron/retention 에서 수행합니다.
 */
export const RETENTION_DAYS = 30;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

export const SAVED_AT_KEY = "my_saju_saved_at";
export const EXPIRES_AT_KEY = "my_saju_expires_at";
export const PURGED_AT_KEY = "my_saju_purged_at";
export const POINTER_KEY = "my_profile_id";
export const SNAPSHOT_KEY = "my_saju";

export const RETENTION_EXPIRED_MESSAGE =
  "30일 보관 기간이 지나 저장한 사주·궁합 정보를 지우고 로그아웃했어요. 다시 로그인하면 새로 시작할 수 있어요.";

export interface RetentionInfo {
  savedAt: string | null;
  expiresAt: string | null;
  expired: boolean;
  /** 남은 일수(올림). 기준이 없으면 null */
  daysLeft: number | null;
}

function pickString(metadata: unknown, key: string): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === "string" && value ? value : null;
}

function parseTime(value: string | null): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/** metadata 에서 보관 기간 정보를 읽습니다. */
export function retentionOf(metadata: unknown): RetentionInfo {
  const savedAt = pickString(metadata, SAVED_AT_KEY);
  const expiresAt = pickString(metadata, EXPIRES_AT_KEY);
  const expiry = parseTime(expiresAt);
  const now = Date.now();
  return {
    savedAt,
    expiresAt,
    expired: expiry !== null && expiry <= now,
    daysLeft:
      expiry === null ? null : Math.max(0, Math.ceil((expiry - now) / (24 * 60 * 60 * 1000))),
  };
}

export function isRetentionExpired(user: Pick<User, "user_metadata">): boolean {
  return retentionOf(user.user_metadata).expired;
}

/** 지금부터 30일 뒤 */
export function retentionExpiry(now = Date.now()): string {
  return new Date(now + RETENTION_MS).toISOString();
}

/**
 * 저장이 일어난 계정의 보관 기간을 '지금부터 30일'로 다시 잡습니다.
 * (마지막 저장 시각 기준 보관 — 다시 저장하면 그만큼 뒤로 늘어납니다)
 */
export async function touchRetention(supabase: SupabaseClient): Promise<void> {
  const now = new Date();
  try {
    await supabase.auth.updateUser({
      data: {
        [SAVED_AT_KEY]: now.toISOString(),
        [EXPIRES_AT_KEY]: retentionExpiry(now.getTime()),
      },
    });
  } catch {
    /* 저장 자체는 성공했으므로 보관 기간 표시 실패는 조용히 넘깁니다. */
  }
}

/** KST 기준 날짜 문구 (예: 2027년 1월 10일) */
export function retentionDateLabel(iso: string | null): string | null {
  const time = parseTime(iso);
  if (time === null) return null;
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(time));
  } catch {
    return iso ? iso.slice(0, 10) : null;
  }
}

/* ------------------------------------------------------------------ 삭제 */

export interface PurgeCounts {
  profiles: number;
  readings: number;
  boards: number;
  entries: number;
}

const ZERO_COUNTS: PurgeCounts = { profiles: 0, readings: 0, boards: 0, entries: 0 };

/**
 * 한 사용자의 서버 저장 데이터를 모두 지웁니다.
 * - saju_profiles · saju_readings: 본인 것
 * - compatibility_boards: 본인 보드 (참여자 항목은 cascade)
 * - board_entries: 남의 보드에 참여자로 남긴 본인 항목
 * 서비스 롤 키가 있으면 그 클라이언트를, 없으면 로그인 세션(RLS)으로 지웁니다.
 */
export async function purgeUserData(
  userId: string,
  sessionClient?: SupabaseClient,
): Promise<PurgeCounts> {
  const db = getSupabaseAdminClient() ?? sessionClient ?? null;
  if (!db) throw new Error("저장 데이터를 지울 Supabase 클라이언트가 없어요.");

  const counts: PurgeCounts = { ...ZERO_COUNTS };

  // 내 보드 id — 참여자 항목까지 함께 지우기 위해 먼저 읽습니다.
  let boardIds: string[] = [];
  try {
    const { data } = await db.from("compatibility_boards").select("id").eq("user_id", userId);
    boardIds = ((data ?? []) as { id: string }[]).map((row) => row.id);
  } catch {
    boardIds = [];
  }

  // 1) 내가 참여자로 남긴 항목
  {
    const { error, count } = await db
      .from("board_entries")
      .delete({ count: "exact" })
      .eq("user_id", userId);
    if (!error) counts.entries += count ?? 0;
  }

  // 2) 내 보드의 참여자 항목 (cascade 누락을 막기 위해 명시적으로)
  if (boardIds.length) {
    const { error, count } = await db
      .from("board_entries")
      .delete({ count: "exact" })
      .in("board_id", boardIds);
    if (!error) counts.entries += count ?? 0;
  }

  // 3) 저장한 풀이
  {
    const { error, count } = await db
      .from("saju_readings")
      .delete({ count: "exact" })
      .eq("user_id", userId);
    if (!error) counts.readings = count ?? 0;
  }

  // 4) 사주 프로필
  {
    const { error, count } = await db
      .from("saju_profiles")
      .delete({ count: "exact" })
      .eq("user_id", userId);
    if (!error) counts.profiles = count ?? 0;
  }

  // 5) 궁합 보드
  {
    const { error, count } = await db
      .from("compatibility_boards")
      .delete({ count: "exact" })
      .eq("user_id", userId);
    if (!error) counts.boards = count ?? 0;
  }

  return counts;
}

function purgeMetadata(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...extra,
    [POINTER_KEY]: null,
    [SNAPSHOT_KEY]: null,
    [PURGED_AT_KEY]: new Date().toISOString(),
  };
}

/** 즉시 삭제 뒤: 세션 클라이언트로 저장 포인터를 비우고 로그아웃합니다. */
export async function deleteSavedDataForUser(
  user: Pick<User, "id" | "user_metadata">,
  supabase: SupabaseClient,
): Promise<PurgeCounts> {
  const counts = await purgeUserData(user.id, supabase);
  // 만료 시각을 지금으로 당겨, 남아 있는 다른 기기의 토큰으로도 다시 들어오지 못하게 합니다.
  const data = purgeMetadata({ [EXPIRES_AT_KEY]: new Date().toISOString() });
  try {
    await supabase.auth.updateUser({ data });
  } catch {
    /* metadata 갱신이 실패해도 데이터 삭제는 이미 끝났습니다. */
  }
  try {
    await supabase.auth.signOut();
  } catch {
    /* 로그아웃 실패는 아래 응답에 영향 없음 */
  }
  return counts;
}

/**
 * 만료된 사용자를 정리합니다: 데이터 삭제 + 저장 포인터 제거.
 * 만료 시각은 지난 값 그대로 둡니다 — 다시 로그인할 때 새 30일이 시작됩니다.
 */
export async function purgeExpiredUser(
  user: Pick<User, "id" | "user_metadata">,
  sessionClient?: SupabaseClient,
): Promise<PurgeCounts> {
  const counts = await purgeUserData(user.id, sessionClient);

  if (sessionClient) {
    try {
      await sessionClient.auth.updateUser({ data: purgeMetadata() });
    } catch {
      /* 무시 */
    }
    return counts;
  }

  const admin = getSupabaseAdminClient();
  if (admin) {
    const merged = purgeMetadata({
      ...(user.user_metadata && typeof user.user_metadata === "object"
        ? (user.user_metadata as Record<string, unknown>)
        : {}),
    });
    try {
      await admin.auth.admin.updateUserById(user.id, { user_metadata: merged });
    } catch {
      /* 무시 */
    }
  }
  return counts;
}

/**
 * 로그인 직후: 만료된 계정이면 옛 데이터를 지우고, 새 30일 보관을 시작합니다.
 * (30일이 지나 자동 로그아웃된 뒤 다시 로그인하면 빈 상태에서 새로 시작)
 */
export async function startRetentionOnLogin(supabase: SupabaseClient): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    if (isRetentionExpired(user)) {
      await purgeExpiredUser(user, supabase);
    }
    await touchRetention(supabase);
  } catch {
    /* 로그인 자체를 막지 않습니다. */
  }
}

/* ------------------------------------------------------------------ 만료 사용자 찾기 */

export interface CronPurgeResult {
  checked: number;
  expired: number;
  purged: { userId: string; counts: PurgeCounts }[];
  failed: number;
}

/** 계정이 가진 저장 데이터의 마지막 저장 시각(없으면 null). */
async function lastSavedAt(admin: SupabaseClient, userId: string): Promise<number | null> {
  const times: number[] = [];
  for (const table of ["saju_profiles", "saju_readings", "compatibility_boards"] as const) {
    try {
      const column = table === "compatibility_boards" ? "created_at" : "updated_at";
      const { data } = await admin
        .from(table)
        .select(column)
        .eq("user_id", userId)
        .order(column, { ascending: false })
        .limit(1);
      const row = ((data ?? []) as Record<string, string>[])[0];
      const value = row?.[column];
      const time = value ? Date.parse(value) : NaN;
      if (Number.isFinite(time)) times.push(time);
    } catch {
      /* 테이블이 없거나 권한이 없으면 건너뜁니다. */
    }
  }
  return times.length ? Math.max(...times) : null;
}

/**
 * 모든 계정을 훑어 만료된 계정의 데이터를 지웁니다 (매일 1회 cron).
 *
 * 만료 시각 기록이 없는 예전 계정은 저장 데이터의 마지막 시각을 기준으로 30일을 계산해
 * 기록해 두고, 이미 지났으면 함께 지웁니다. (정책 도입 전 데이터도 같은 규칙 적용)
 */
export async function purgeExpiredUsers(): Promise<CronPurgeResult> {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error("서비스 롤 키가 없어 만료 정리를 실행할 수 없어요.");

  const result: CronPurgeResult = { checked: 0, expired: 0, purged: [], failed: 0 };
  const perPage = 200;

  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(error.message);
    const users = data?.users ?? [];
    result.checked += users.length;

    for (const user of users) {
      const info = retentionOf(user.user_metadata);

      // 만료 기록이 없는 예전 계정 — 마지막 저장 시각과 정책 시행일 중 늦은 쪽부터
      // 30일을 계산합니다. (정책 시작 전 데이터를 곧바로 지우지 않고 30일의 여유를 둠)
      if (!info.expiresAt) {
        const anchor = await lastSavedAt(admin, user.id);
        if (anchor === null) continue;
        const expires = Math.max(anchor + RETENTION_MS, Date.now() + RETENTION_MS);
        const metadata = {
          ...(user.user_metadata && typeof user.user_metadata === "object"
            ? (user.user_metadata as Record<string, unknown>)
            : {}),
          [SAVED_AT_KEY]: new Date(anchor).toISOString(),
          [EXPIRES_AT_KEY]: new Date(expires).toISOString(),
        };
        try {
          await admin.auth.admin.updateUserById(user.id, { user_metadata: metadata });
        } catch {
          result.failed += 1;
          continue;
        }
        if (expires > Date.now()) continue;
      } else if (!info.expired) {
        continue;
      }

      result.expired += 1;
      try {
        const counts = await purgeExpiredUser(user);
        result.purged.push({ userId: user.id, counts });
      } catch {
        result.failed += 1;
      }
    }

    if (users.length < perPage) break;
  }

  return result;
}
