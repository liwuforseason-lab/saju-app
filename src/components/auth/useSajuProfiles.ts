"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/useAuth";
import {
  PROFILES_EVENT,
  clearLocalProfiles,
  deleteLocalProfile,
  emitProfilesChanged,
  forgetAccountTag,
  getActiveProfileId,
  normalizeProfileInput,
  pickActiveProfile,
  pickPersonalProfile,
  pruneLocalProfiles,
  readAccountTag,
  readLocalProfiles,
  relationFromDb,
  rememberAccountTag,
  saveLocalProfile,
  setActiveProfileId,
  type ProfileInput,
  type ProfileTag,
  type SajuProfile,
} from "@/lib/saju-profiles";

interface AccountRow {
  id: string;
  name: string;
  relation: string;
  gender: "n" | "f" | "m";
  calendar: "solar" | "lunar";
  is_leap_month: boolean;
  birth_year: number;
  birth_month: number;
  birth_day: number;
  birth_time_index: number;
  created_at: string;
  updated_at: string;
}

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

function accountRowToProfile(row: AccountRow): SajuProfile {
  const saved = Date.parse(row.updated_at || row.created_at);
  const savedAt = Number.isFinite(saved) ? saved : Date.now();
  const expiresAt = savedAt + RETENTION_MS;
  return {
    id: row.id,
    name: row.name === "나" ? "" : row.name,
    relation: readAccountTag(row.id) ?? relationFromDb(row.relation),
    gender: row.gender,
    calendar: row.calendar,
    leap: row.is_leap_month,
    year: row.birth_year,
    month: row.birth_month,
    day: row.birth_day,
    timeIndex: row.birth_time_index,
    savedAt: new Date(savedAt).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(),
    daysLeft: Math.max(0, Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000))),
    source: "account",
  };
}

export interface ProfilesResult {
  ok: boolean;
  message?: string;
  id?: string;
}

export interface SajuProfilesApi {
  /** 저장된 프로필 (본인·가족·연인·친구) */
  profiles: SajuProfile[];
  /** 지금 화면에서 쓸 프로필 (선택한 것 → 본인 → 최근) */
  active: SajuProfile | null;
  /** '내 사주'(본인 태그) — 맞춤 메인·알림에 씁니다. */
  personal: SajuProfile | null;
  loading: boolean;
  saving: boolean;
  /** 지금 저장 위치: 브라우저(비로그인) · 계정(로그인) */
  storage: "local" | "account";
  /** 계정 저장으로 넘어가지 못했을 때의 이유 */
  notice: string | null;
  error: string | null;
  save: (input: ProfileInput, id?: string) => Promise<ProfilesResult>;
  remove: (id: string) => Promise<ProfilesResult>;
  activate: (id: string) => void;
  /** 비로그인 저장을 한 번에 지웁니다. */
  clearLocal: () => number;
  reload: () => Promise<void>;
}

/**
 * 여러 사람의 사주 프로필을 읽고 저장합니다.
 * 로그인했으면 계정(/api/profiles), 아니면 이 브라우저(localStorage, 30일)를 씁니다.
 */
export function useSajuProfiles(): SajuProfilesApi {
  const { user, loading: authLoading } = useAuth();
  const authPending = authLoading;
  const loggedIn = Boolean(user);
  const [profiles, setProfiles] = useState<SajuProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [storage, setStorage] = useState<"local" | "account">("local");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const alive = useRef(true);
  /** 목록 조회가 겹칠 때 늦게 도착한 옛 응답이 새 목록을 덮지 않도록 하는 순번 */
  const requestId = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const readLocal = useCallback(() => {
    const list = readLocalProfiles();
    setProfiles(list);
    setStorage("local");
    setLoading(false);
    return list;
  }, []);

  const fetchAccount = useCallback(async (): Promise<SajuProfile[] | null> => {
    try {
      const response = await fetch("/api/profiles", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (response.status === 401) return null;
      if (!response.ok) throw new Error("read_failed");
      const data = (await response.json()) as { profiles?: AccountRow[] };
      const rows = Array.isArray(data.profiles) ? data.profiles : [];
      return rows.map(accountRowToProfile);
    } catch {
      return null;
    }
  }, []);

  const reload = useCallback(async () => {
    pruneLocalProfiles();
    if (authLoading) return;
    if (!loggedIn) {
      readLocal();
      return;
    }
    const ticket = ++requestId.current;
    setLoading(true);
    const list = await fetchAccount();
    if (!alive.current || ticket !== requestId.current) return;
    if (list) {
      setProfiles(list);
      setStorage("account");
      setNotice(null);
    } else {
      // 세션이 이미 끝났거나 서버에 닿지 못했습니다. 이 브라우저 저장으로 이어 갑니다.
      const local = readLocalProfiles();
      setProfiles(local);
      setStorage("local");
      setNotice(
        local.length
          ? "계정에 닿지 못해 이 브라우저에 저장된 프로필을 보여 드려요."
          : null,
      );
    }
    setLoading(false);
  }, [authLoading, fetchAccount, loggedIn, readLocal]);

  useEffect(() => {
    if (authLoading) return;
    void reload();
  }, [authLoading, loggedIn, reload]);

  // 비로그인 상태에서 다른 화면·탭이 프로필을 바꾸면 바로 다시 읽습니다.
  // 로그인 상태에서도 저장·삭제 뒤 계정 목록을 다시 읽습니다.
  useEffect(() => {
    const onChange = () => {
      if (loggedIn) {
        void reload();
        return;
      }
      setProfiles(readLocalProfiles());
      setActiveId(getActiveProfileId());
    };
    window.addEventListener(PROFILES_EVENT, onChange);
    return () => window.removeEventListener(PROFILES_EVENT, onChange);
  }, [loggedIn, reload]);

  useEffect(() => {
    setActiveId(getActiveProfileId());
  }, [profiles]);

  const save = useCallback(
    async (input: ProfileInput, id?: string): Promise<ProfilesResult> => {
      const normalized = normalizeProfileInput(input);
      if (!normalized) {
        return { ok: false, message: "생년월일을 다시 확인해 주세요." };
      }
      // 로그인 상태를 아직 확인하는 중이면, 계정 저장 대신 브라우저에 저장되는 일이 없게 기다립니다.
      if (authPending || loading) {
        return { ok: false, message: "로그인 상태를 확인하는 중이에요. 잠시 후 다시 눌러 주세요." };
      }
      const displayName = normalized.name || (normalized.relation === "self" ? "나" : "지인");

      if (!loggedIn) {
        const result = saveLocalProfile({ ...normalized, name: displayName }, id);
        if (result.ok) setProfiles(result.profiles);
        setActiveId(result.id ?? getActiveProfileId());
        setStorage("local");
        return { ok: result.ok, message: result.message, id: result.id };
      }

      setSaving(true);
      setError(null);
      try {
        const body = {
          name: displayName,
          relation: normalized.relation,
          gender: normalized.gender,
          calendar: normalized.calendar,
          leap: normalized.leap,
          year: normalized.year,
          month: normalized.month,
          day: normalized.day,
          timeIndex: normalized.timeIndex,
        };
        const response = await fetch(id ? `/api/profiles/${id}` : "/api/profiles", {
          method: id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(body),
        });
        const data = (await response.json().catch(() => null)) as
          | { profile?: AccountRow; message?: string }
          | null;

        if (!response.ok || !data?.profile) {
          setError(data?.message ?? "프로필을 저장하지 못했어요.");
          return { ok: false, message: data?.message ?? "프로필을 저장하지 못했어요." };
        }

        rememberAccountTag(data.profile.id, normalized.relation as ProfileTag);
        setActiveProfileId(data.profile.id);
        setActiveId(data.profile.id);
        // 저장 응답을 바로 목록에 반영합니다(다시 조회하지 않아 늦게 온 옛 목록에 덮이지 않음).
        const saved = accountRowToProfile(data.profile);
        requestId.current += 1;
        setProfiles((prev) => [saved, ...prev.filter((profile) => profile.id !== saved.id)]);
        setStorage("account");
        return { ok: true, id: data.profile.id };
      } catch {
        return { ok: false, message: "네트워크 문제로 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
      } finally {
        setSaving(false);
      }
    },
    [authPending, fetchAccount, loading, loggedIn],
  );

  const remove = useCallback(
    async (id: string): Promise<ProfilesResult> => {
      if (!loggedIn) {
        setProfiles(deleteLocalProfile(id));
        setActiveId(getActiveProfileId());
        return { ok: true };
      }

      setSaving(true);
      try {
        const response = await fetch(`/api/profiles/${id}`, {
          method: "DELETE",
          credentials: "same-origin",
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as { message?: string } | null;
          return { ok: false, message: data?.message ?? "프로필을 삭제하지 못했어요." };
        }
        forgetAccountTag(id);
        if (getActiveProfileId() === id) setActiveProfileId(null);
        requestId.current += 1;
        setProfiles((prev) => prev.filter((profile) => profile.id !== id));
        return { ok: true };
      } catch {
        return { ok: false, message: "네트워크 문제로 삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
      } finally {
        setSaving(false);
      }
    },
    [loggedIn],
  );

  const activate = useCallback((id: string) => {
    setActiveProfileId(id);
    setActiveId(id);
  }, []);

  const clearLocal = useCallback(() => {
    const count = clearLocalProfiles();
    setProfiles([]);
    setActiveId(null);
    emitProfilesChanged();
    return count;
  }, []);

  const active = pickActiveProfile(profiles, activeId);
  // 맞춤 메인·알림은 '본인' 프로필만 씁니다. (연인·가족 사주로 내 운세를 대신하지 않음)
  const personal = pickPersonalProfile(profiles);

  return {
    profiles,
    active,
    personal,
    loading: authLoading || loading,
    saving,
    storage,
    notice,
    error,
    save,
    remove,
    activate,
    clearLocal,
    reload,
  };
}
