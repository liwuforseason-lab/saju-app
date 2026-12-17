"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AdSlot from "@/components/ads/AdSlot";
import AuthChip from "@/components/auth/AuthChip";
import BottomTabs from "@/components/kid/BottomTabs";
import { useAuth } from "@/components/auth/useAuth";
import { useMySaju } from "@/components/auth/useMySaju";
import SiteFooter from "@/components/SiteFooter";
import InputPrivacyNote from "@/components/site/InputPrivacyNote";
import BrandMark from "@/components/site/BrandMark";
import ShareMenu from "@/components/share/ShareMenu";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import BirthFields, { EMPTY_BIRTH, type BirthValue } from "./BirthFields";
import ProfilePicker from "@/components/profiles/ProfilePicker";
import HubMap from "./HubMap";
import RankList from "./RankList";
import {
  RELATION_OPTIONS,
  birthFromEntryRow,
  buildPerson,
  loadLocalEntries,
  ownerFromRow,
  personFromEntryView,
  saveLocalEntries,
  sortByScore,
  type BoardEntryRow,
  type BoardPerson,
  type BoardRelation,
  type BoardRow,
  type PublicEntryView,
} from "@/lib/board";
import { formFromSearchParams } from "@/lib/form";
import { validateBirth } from "@/lib/birth-validation";
import {
  isBirthComplete,
  readBoardBirth,
  readSajuInput,
  saveBoardBirth,
  saveGunghapForReport,
} from "@/lib/browser-session";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";
import type { NormalizedBirth } from "@/lib/validation";

/** 초대 링크로 연 보드의 주인 요약 (생년월일 없이 화면에 필요한 값만) */
interface GuestOwner {
  name: string;
  dayGan: string;
  animal: string;
  emoji: string;
}

function BoardScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams?.toString() ?? "";
  const { configured, loading: authLoading, user } = useAuth();
  const { show } = useToast();

  const [engine, setEngine] = useState<SajuEngine | null>(null);
  const [me, setMe] = useState<SajuResult | null>(null);
  const [owner, setOwner] = useState<NormalizedBirth | null>(null);
  const [people, setPeople] = useState<BoardPerson[]>([]);
  const [search, setSearch] = useState<string | null>(null);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [boardTitle, setBoardTitle] = useState("");
  const [inviteSlug, setInviteSlug] = useState<string | null>(null);
  const [shareSlug, setShareSlug] = useState<string | null>(null);
  const [joinedName, setJoinedName] = useState<string | null>(null);
  const [joinedBirth, setJoinedBirth] = useState<NormalizedBirth | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [guestOwner, setGuestOwner] = useState<GuestOwner | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [savingBoard, setSavingBoard] = useState(false);

  const [setupName, setSetupName] = useState("");
  const [setupBirth, setSetupBirth] = useState<BirthValue>(EMPTY_BIRTH);
  const [setupError, setSetupError] = useState<string | null>(null);
  /** 이 탭에서 마지막으로 넣은 생년월일로 채운 경우 */
  const [filledFromRecent, setFilledFromRecent] = useState(false);

  // 로그인한 계정에 저장된 내 사주가 있으면 '내 사주부터' 칸을 채워 둡니다.
  const { saju: mySaju, loading: mySajuLoading } = useMySaju();
  const prefilledSetup = useRef(false);

  const [addName, setAddName] = useState("");
  const [addRelation, setAddRelation] = useState<BoardRelation>("friend");
  const [addBirth, setAddBirth] = useState<BirthValue>(EMPTY_BIRTH);
  const [adding, setAdding] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [promptSave, setPromptSave] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(false);

  /* ---------------------------------------------- 0) URL 쿼리 읽기 */
  // 탭으로 /board 에 다시 들어오면 이전에 열었던 보드 화면을 비우고 내 사주부터 시작합니다.
  useEffect(() => {
    setSearch(queryString);
    const params = new URLSearchParams(queryString);
    const id = params.get("b");
    const invite = params.get("invite")?.trim() || null;
    setBoardId(id);
    setInviteSlug(invite);

    if (!id) {
      setBoardTitle("");
      setShareSlug(null);
      setIsOwner(true);
      setGuestOwner(null);
      setGuestMode(false);
      setPeople([]);
      setJoinedName(null);
      setJoinedBirth(null);
      setBoardError(null);
    }
  }, [queryString]);

  /* ------------------------------------- 0-1) 초대 링크(slug) → 보드 열기 */
  useEffect(() => {
    if (!inviteSlug) return;
    let alive = true;
    setInviteLoading(true);

    (async () => {
      try {
        const response = await fetch(
          `/api/boards/invite/${encodeURIComponent(inviteSlug)}`,
          { cache: "no-store" },
        );
        const data = (await response.json().catch(() => null)) as
          | { board?: BoardRow; message?: string }
          | null;

        if (!alive) return;

        if (!response.ok || !data?.board) {
          setBoardError(
            data?.message ??
              "초대 링크를 열지 못했어요. 링크가 만료됐는지 확인해 주세요.",
          );
          return;
        }

        setBoardError(null);
        setShareSlug(data.board.share_slug);
        setBoardTitle(data.board.title ?? "");
        setBoardId(data.board.id);
      } catch {
        if (alive) {
          setBoardError("초대 링크를 열지 못했어요. 잠시 후 다시 시도해 주세요.");
        }
      } finally {
        if (alive) setInviteLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [inviteSlug]);

  /* ------------------------------------------------ 1) 엔진 + URL의 내 사주 */
  useEffect(() => {
    if (search === null) return;
    let alive = true;
    (async () => {
      try {
        const mod = await import("@/lib/saju");
        if (!alive) return;
        setEngine(mod.Saju);

        const parsed = formFromSearchParams(new URLSearchParams(search));
        if (!parsed) {
          // 주소에 생년월일이 없는 것이 기본입니다. 결과 화면에서 넘어올 때만
          // 이 탭의 브라우저 상태(sessionStorage)로 내 사주를 이어받습니다.
          const stored = readBoardBirth();
          if (!stored) {
            // 이 탭에서 /today·/saju·/report 에 넣은 생년월일이 있으면 '내 사주부터' 칸에 채워 둡니다.
            const shared = readSajuInput();
            if (shared && isBirthComplete(shared)) {
              setSetupName(shared.name);
              setSetupBirth({
                gender: shared.gender,
                calendar: shared.calendar,
                leap: shared.leap,
                year: shared.year,
                month: shared.month,
                day: shared.day,
                timeIndex: shared.timeIndex,
              });
              setFilledFromRecent(true);
            }
            return;
          }
          try {
            const computed = mod.computeSaju(stored);
            if (!alive) return;
            setOwner(stored);
            setMe(computed);
            setSetupName(stored.name);
            setSetupBirth({
              gender: stored.gender,
              calendar: stored.calendar,
              leap: stored.leap,
              year: stored.year,
              month: stored.month,
              day: stored.day,
              timeIndex: stored.timeIndex,
            });
          } catch {
            /* 저장된 값으로 계산할 수 없으면 입력 화면을 그대로 보여 줍니다. */
          }
          return;
        }

        const birth: NormalizedBirth = {
          name: parsed.name,
          gender: parsed.gender,
          calendar: parsed.calendar,
          leap: parsed.leap,
          year: parsed.year,
          month: parsed.month,
          day: parsed.day,
          timeIndex: parsed.timeIndex,
        };

        try {
          const computed = mod.computeSaju(birth);
          if (!alive) return;
          setOwner(birth);
          setMe(computed);
          setSetupName(parsed.name);
          setSetupBirth({
            gender: parsed.gender,
            calendar: parsed.calendar,
            leap: parsed.leap,
            year: parsed.year,
            month: parsed.month,
            day: parsed.day,
            timeIndex: parsed.timeIndex,
          });
        } catch (caught) {
          if (!alive) return;
          setSetupError(
            caught instanceof Error
              ? caught.message
              : "생년월일을 다시 확인해 주세요.",
          );
        }
      } catch {
        if (alive) setBoardError("만세력 엔진을 불러오지 못했어요. 새로고침해 주세요.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [search]);

  /* -------------------------------------- 1-1) 저장된 내 사주로 빈 칸 채우기 */
  useEffect(() => {
    if (prefilledSetup.current || mySajuLoading || search === null) return;
    prefilledSetup.current = true;
    if (!mySaju) return;
    // 주소·브라우저 상태로 들어온 사주가 있으면 그쪽이 우선입니다.
    if (search && formFromSearchParams(new URLSearchParams(search))) return;
    if (readBoardBirth()) return;
    if (isBirthComplete(readSajuInput())) return;
    setSetupName(mySaju.name);
    setSetupBirth({
      gender: mySaju.gender,
      calendar: mySaju.calendar,
      leap: mySaju.leap,
      year: mySaju.year,
      month: mySaju.month,
      day: mySaju.day,
      timeIndex: mySaju.timeIndex,
    });
  }, [mySaju, mySajuLoading, search]);

  /* ------------------------------------------- 2) 저장된 보드 불러오기 */
  useEffect(() => {
    if (!boardId) return;
    let alive = true;
    setLoadingBoard(true);

    (async () => {
      try {
        // 초대 링크로 들어온 경우에만 손님 자격으로 엽니다(번호만으로는 열리지 않음).
        const query = inviteSlug ? `?invite=${encodeURIComponent(inviteSlug)}` : "";
        const response = await fetch(`/api/boards/${boardId}${query}`, {
          cache: "no-store",
        });
        const data = (await response.json().catch(() => null)) as
          | {
              board?: Partial<BoardRow> & { id: string };
              owner?: GuestOwner;
              entries?: BoardEntryRow[] | PublicEntryView[];
              isOwner?: boolean;
              message?: string;
            }
          | null;

        if (!alive) return;

        if (!response.ok || !data?.board) {
          setBoardError(
            data?.message ?? "보드를 불러오지 못했어요. 링크를 다시 확인해 주세요.",
          );
          return;
        }

        setBoardError(null);
        setBoardTitle(data.board.title ?? "");
        setShareSlug(data.board.share_slug ?? null);

        // 초대받은 손님: 서버가 계산해 둔 결과만 받습니다(생년월일 없음).
        if (!data.isOwner && data.owner) {
          setGuestOwner(data.owner);
          setGuestMode(true);
          setOwner(null);
          setMe(null);
          setIsOwner(false);
          setPeople(
            sortByScore(
              ((data.entries ?? []) as PublicEntryView[]).map(personFromEntryView),
            ),
          );
          return;
        }

        if (!engine) return;
        if (!data.owner && !("owner_birth_year" in data.board)) {
          setBoardError("보드를 열 수 없어요. 초대 링크로 다시 들어와 주세요.");
          return;
        }

        const serverOwner = ownerFromRow(data.board as BoardRow);
        let meResult: SajuResult;
        try {
          meResult = engine.computeSaju(serverOwner);
        } catch {
          setBoardError("보드 주인의 사주를 계산하지 못했어요.");
          return;
        }

        const rows = (data.entries ?? []) as BoardEntryRow[];
        const mapped = rows.map((row) =>
          buildPerson(engine, meResult, {
            nickname: row.nickname,
            relation: row.relation,
            birth: birthFromEntryRow(row),
            key: row.id,
            serverId: row.id,
            score: row.compat_score,
            label: row.compat_label,
          }),
        );

        if (!alive) return;
        setGuestOwner(null);
        setGuestMode(false);
        setOwner(serverOwner);
        setMe(meResult);
        setIsOwner(Boolean(data.isOwner));
        setPeople(sortByScore(mapped));
      } catch {
        if (alive) setBoardError("보드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      } finally {
        if (alive) setLoadingBoard(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [boardId, engine, inviteSlug]);

  /* ------------------------------------- 3) 이 브라우저에만 있던 참여자 합치기 */
  useEffect(() => {
    if (!engine || !me || !owner) return;
    // 초대 링크로 연 보드는 서버 기록만 보여 줍니다(이 브라우저 기록과 섞지 않음).
    if (inviteSlug) return;
    const stored = loadLocalEntries(owner);
    if (stored.length === 0) return;

    setPeople((prev) => {
      const seen = new Set(
        prev.map((person) =>
          person.birth
            ? `${person.nickname}|${person.birth.calendar}|${person.birth.year}-${person.birth.month}-${person.birth.day}`
            : `${person.nickname}|${person.key}`,
        ),
      );

      const restored: BoardPerson[] = [];
      for (const entry of stored) {
        const key = `${entry.nickname}|${entry.birth.calendar}|${entry.birth.year}-${entry.birth.month}-${entry.birth.day}`;
        if (seen.has(key)) continue;
        seen.add(key);
        try {
          restored.push(
            buildPerson(engine, me, {
              nickname: entry.nickname,
              relation: entry.relation,
              birth: entry.birth,
            }),
          );
        } catch {
          /* 계산할 수 없는 예전 기록은 건너뜁니다. */
        }
      }

      return restored.length ? sortByScore([...prev, ...restored]) : prev;
    });
    // 복원은 사주가 확정된 뒤 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId, engine, me, owner]);

  const persistLocal = useCallback(
    (next: BoardPerson[]) => {
      if (!owner) return;
      saveLocalEntries(
        owner,
        next
          .filter((person) => !person.serverId && person.birth)
          .map((person) => ({
            nickname: person.nickname,
            relation: person.relation,
            birth: person.birth as NormalizedBirth,
          })),
      );
    },
    [owner],
  );

  const ranked = useMemo(() => sortByScore(people), [people]);

  /** 1위와의 심화 케미 리포트로 넘길 쿼리 (무료) — 내 보드(주인 화면)에서만 */
  const deepReportHref = useMemo(() => {
    if (!owner || ranked.length === 0) return null;
    if (boardId && !isOwner) return null;
    if (guestMode) return null;
    const top = ranked[0];
    if (!top.birth) return null;
    return top.birth;
  }, [owner, ranked, boardId, isOwner, guestMode]);

  /** 1위와의 심화 궁합으로 이동 — 주소에 생년월일을 넣지 않고 브라우저 상태로 넘깁니다. */
  const openDeepReport = () => {
    if (!owner || !deepReportHref) return;
    saveGunghapForReport({ me: owner, partner: deepReportHref as NormalizedBirth });
    router.push("/report/gunghap");
  };

  /** 저장 전(로컬) 보드는 이 화면을 연 사람이 주인입니다. */
  const viewerIsOwner = boardId ? isOwner : true;

  /* ------------------------------------------------------- 내 보드 시작하기 */
  const startBoard = (override?: NormalizedBirth) => {
    if (!engine) return;
    const birth: NormalizedBirth = override ?? {
      name: setupName.trim(),
      gender: setupBirth.gender,
      calendar: setupBirth.calendar,
      leap: setupBirth.leap,
      year: setupBirth.year,
      month: setupBirth.month,
      day: setupBirth.day,
      timeIndex: setupBirth.timeIndex,
    };
    const invalid = validateBirth(birth);
    if (invalid) {
      setSetupError(invalid);
      return;
    }
    try {
      const computed = engine.computeSaju(birth);
      const keepBoardId = viewerIsOwner ? boardId : null;
      setOwner(birth);
      setMe(computed);
      setSetupError(null);

      if (!viewerIsOwner) {
        // 친구 보드에서 나만의 보드를 새로 시작하는 경우
        setBoardId(null);
        setBoardTitle("");
        setShareSlug(null);
        setInviteSlug(null);
        setIsOwner(true);
        setJoinedName(null);
        setPeople([]);
      }

      // 주소에는 생년월일을 넣지 않고, 이 탭의 브라우저 상태로만 이어 씁니다.
      saveBoardBirth(birth);
      const target = keepBoardId ? `/board?b=${keepBoardId}` : "/board";
      window.history.replaceState(null, "", target);
      setSearch(keepBoardId ? `b=${keepBoardId}` : "");
      show("내 궁합 보드를 열었어요. 친구를 추가해 보세요!");
    } catch (caught) {
      setSetupError(
        caught instanceof Error ? caught.message : "생년월일을 다시 확인해 주세요.",
      );
    }
  };

  /* ------------------------------------------------------------ 사람 추가 */
  const addPerson = async () => {
    const guestInvite = Boolean(inviteSlug) && !viewerIsOwner;
    // 내 보드에서는 내 사주(me)가 있어야 점수를 계산합니다.
    // 초대받은 손님은 보드 주인의 사주 없이 서버가 계산해 줍니다.
    if (!guestInvite && (!engine || !me || !owner)) return;

    const nickname = addName.trim();
    if (!nickname) {
      show("닉네임을 입력해 주세요.");
      return;
    }

    const birth: NormalizedBirth = {
      name: nickname,
      gender: addBirth.gender,
      calendar: addBirth.calendar,
      leap: addBirth.leap,
      year: addBirth.year,
      month: addBirth.month,
      day: addBirth.day,
      timeIndex: addBirth.timeIndex,
    };

    if (
      people.some(
        (person) =>
          person.nickname === nickname &&
          person.birth &&
          person.birth.year === birth.year &&
          person.birth.month === birth.month &&
          person.birth.day === birth.day,
      )
    ) {
      show("이미 보드에 있는 사람이에요.");
      return;
    }

    let person: BoardPerson | null = null;
    // 손님 화면은 서버가 계산한 결과를 그대로 받으므로 여기서 미리 계산하지 않습니다.
    if (!guestInvite && engine && me) {
      try {
        person = buildPerson(engine, me, {
          nickname,
          relation: addRelation,
          birth,
        });
      } catch (caught) {
        show(
          caught instanceof Error
            ? caught.message
            : "생년월일을 다시 확인해 주세요.",
        );
        return;
      }
    }

    setAdding(true);
    try {
      // 초대 링크로 들어온 사람은 로그인 없이도 서버 보드에 참여합니다.
      // 저장된 내 보드에 내가 추가할 때는 로그인 세션으로 저장합니다.
      const ownerSave =
        Boolean(boardId) && configured && Boolean(user) && viewerIsOwner;
      const endpoint = guestInvite
        ? `/api/boards/invite/${encodeURIComponent(inviteSlug as string)}/entries`
        : ownerSave
          ? `/api/boards/${boardId}/entries`
          : null;

      if (endpoint) {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nickname, relation: addRelation, birth }),
        });
        const data = (await response.json().catch(() => null)) as
          | { entry?: BoardEntryRow; message?: string; reused?: boolean }
          | null;

        if (!response.ok || !data?.entry) {
          show(data?.message ?? "보드에 추가하지 못했어요. 잠시 후 다시 시도해 주세요.");
          return;
        }

        if (guestInvite) {
          const score = data.entry.compat_score ?? 0;
          person = {
            key: data.entry.id,
            serverId: data.entry.id,
            nickname: data.entry.nickname,
            relation: data.entry.relation,
            score,
            label: data.entry.compat_label ?? "",
            tag: data.entry.compat_tag ?? "",
            ganText: "",
            zhiText: "",
            advice: [],
            birth,
          };
          setJoinedName(data.entry.nickname);
          setJoinedBirth(birth);
        } else if (engine && me) {
          person = buildPerson(engine, me, {
            nickname: data.entry.nickname,
            relation: data.entry.relation,
            birth: birthFromEntryRow(data.entry),
            key: data.entry.id,
            serverId: data.entry.id,
            score: data.entry.compat_score,
            label: data.entry.compat_label,
          });
        }
      }

      if (!person) {
        show("보드에 추가하지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }

      const added = person;

      const next = people.some((entry) => entry.key === added.key)
        ? sortByScore(
            people.map((entry) => (entry.key === added.key ? added : entry)),
          )
        : sortByScore([...people, added]);
      setPeople(next);
      persistLocal(next);

      const rank = next.findIndex((entry) => entry.key === added.key) + 1;
      show(`${nickname} 님을 ${rank}위에 올렸어요 · ${added.tag}`);

      setAddName("");
      setAddRelation("friend");
      setAddBirth({ ...EMPTY_BIRTH });
    } finally {
      setAdding(false);
    }
  };

  /* -------------------------------------------------------------- 삭제 */
  const deletePerson = async (person: BoardPerson) => {
    if (!window.confirm(`${person.nickname} 님을 보드에서 뺄까요?`)) return;

    setDeletingKey(person.key);
    try {
      if (person.serverId && boardId) {
        const response = await fetch(
          `/api/boards/${boardId}/entries/${person.serverId}`,
          { method: "DELETE" },
        );
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as
            | { message?: string }
            | null;
          show(data?.message ?? "삭제하지 못했어요.");
          return;
        }
      }
      const next = people.filter((entry) => entry.key !== person.key);
      setPeople(next);
      persistLocal(next);
      show("보드에서 뺐어요.");
    } finally {
      setDeletingKey(null);
    }
  };

  /* ------------------------------------------------------- 보드 저장/공유 */
  const saveBoard = async (): Promise<BoardRow | null> => {
    if (!owner) return null;

    if (!configured) {
      setPromptSave(true);
      return null;
    }
    if (!user) {
      setPromptSave(true);
      return null;
    }

    setSavingBoard(true);
    try {
      const response = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: owner }),
      });
      const data = (await response.json().catch(() => null)) as
        | { board?: BoardRow; message?: string }
        | null;

      if (!response.ok || !data?.board) {
        show(data?.message ?? "보드를 저장하지 못했어요.");
        return null;
      }

      const newId = data.board.id;
      setBoardId(newId);
      setBoardTitle(data.board.title ?? "");
      setShareSlug(data.board.share_slug ?? null);
      setIsOwner(true);

      const q = new URLSearchParams(search ?? "");
      q.delete("n");
      q.delete("g");
      q.delete("cal");
      q.delete("leap");
      q.delete("y");
      q.delete("m");
      q.delete("d");
      q.delete("t");
      q.set("b", newId);
      router.replace(`/board?${q.toString()}`, { scroll: false });

      // 로컬에만 있던 참여자들을 서버 보드로 옮깁니다.
      const localOnly = people.filter((person) => !person.serverId);
      const uploaded: BoardPerson[] = [];
      for (const person of localOnly) {
        const entryResponse = await fetch(`/api/boards/${newId}/entries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nickname: person.nickname,
            relation: person.relation,
            birth: person.birth,
          }),
        });
        if (!entryResponse.ok) continue;
        const entryData = (await entryResponse.json().catch(() => null)) as
          | { entry?: BoardEntryRow }
          | null;
        if (entryData?.entry) {
          uploaded.push(
            buildPerson(engine!, me!, {
              nickname: entryData.entry.nickname,
              relation: entryData.entry.relation,
              birth: birthFromEntryRow(entryData.entry),
              key: entryData.entry.id,
              serverId: entryData.entry.id,
              score: entryData.entry.compat_score,
              label: entryData.entry.compat_label,
            }),
          );
        }
      }
      if (uploaded.length) {
        setPeople(sortByScore(uploaded));
        saveLocalEntries(owner, []);
      }

      show("보드를 저장했어요. 이제 친구들과 함께 채울 수 있어요.");
      return data.board;
    } catch {
      show("보드를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return null;
    } finally {
      setSavingBoard(false);
    }
  };

  /** 저장된 보드는 짧은 초대 링크(slug)로만 공유합니다(생년월일 링크는 만들지 않음). */
  const inviteUrl = () => {
    if (shareSlug) {
      return `${window.location.origin}/board?invite=${shareSlug}`;
    }
    return "";
  };

  /**
   * 초대 링크를 확보합니다. 아직 저장하지 않은 보드라면 먼저 저장해서
   * 친구가 참여할 수 있는(=기록이 남는) 링크를 만듭니다.
   */
  const ensureInviteUrl = async (): Promise<string | null> => {
    if (shareSlug) {
      return `${window.location.origin}/board?invite=${shareSlug}`;
    }
    if (!owner) return null;
    if (!boardId) {
      const saved = await saveBoard();
      if (saved?.share_slug) {
        return `${window.location.origin}/board?invite=${saved.share_slug}`;
      }
      return null;
    }
    return inviteUrl() || null;
  };

  /* ---------------------------------------------------------------- 렌더 */
  /** 마운트 후 URL 쿼리를 읽기 전에는 보드 종류를 알 수 없어 아무것도 그리지 않습니다. */
  const routeReady = search !== null;
  const emptyBoard = !guestOwner && (!owner || !me);
  const center: GuestOwner | null = guestOwner
    ? guestOwner
    : me
      ? {
          name: owner?.name ?? "",
          dayGan: me.dayGan,
          animal: me.animal,
          emoji: me.ilgan.emoji,
        }
      : null;
  const displayTitle =
    boardTitle ||
    (owner?.name
      ? `${owner.name} 님의 궁합 보드`
      : guestOwner?.name
        ? `${guestOwner.name} 님의 궁합 보드`
        : "내 궁합 보드");

  const joinedPerson = joinedName
    ? ranked.find((person) => person.nickname === joinedName) ?? null
    : null;
  const joinedRank = joinedPerson
    ? ranked.findIndex((person) => person.key === joinedPerson.key) + 1
    : 0;
  const myBoardBirth = joinedPerson?.birth ?? joinedBirth;

  /** 손님 화면에서 '내 보드 만들기' — 주소 대신 브라우저 상태로 내 생년월일을 넘깁니다. */
  const openMyBoard = () => {
    if (myBoardBirth) {
      saveBoardBirth({
        ...myBoardBirth,
        name: joinedName ?? myBoardBirth.name ?? "",
      });
    }
    router.push("/board");
  };

  return (
    <>
      <div className="ambient" aria-hidden="true">
        <span className="ambient__glow ambient__glow--a" />
        <span className="ambient__glow ambient__glow--b" />
      </div>

      <main className="page-shell page-shell--with-tabs">
        <header className="topbar">
          <Link className="brand" href="/">
            <BrandMark className="brand__mark" />
            <span className="brand__text">달서당</span>
          </Link>
          <div className="topbar__right">
            <AuthChip />
          </div>
        </header>

        <div className="page-head">
          <p className="kicker">궁합 줄세우기</p>
          <h1>{displayTitle}</h1>
          <p>
            {viewerIsOwner || boardError
              ? "내 사주를 가운데 두고 친구·연인·최애와의 궁합을 점수 순으로 줄 세워요. 초대 링크를 보내면 친구가 직접 자기 점수를 확인할 수 있어요."
              : "친구의 사주를 가운데 두고, 내 궁합이 몇 위인지 확인해 보세요."}
          </p>
        </div>

        {boardError ? (
          <div className="notice" style={{ borderColor: "rgba(196,101,90,.3)" }}>
            <p className="notice__title">
              <span className="notice__badge" aria-hidden="true">
                !
              </span>
              보드를 열지 못했어요
            </p>
            <p>{boardError}</p>
            <p>
              {/* 같은 화면 안에서 이동하면 이전 보드 상태가 남으므로 새로 열어 줍니다. */}
              <a href="/board">내 보드 새로 만들기 →</a>
            </p>
          </div>
        ) : null}

        {inviteLoading || (loadingBoard && emptyBoard) ? (
          <section className="card">
            <p className="body">초대 링크를 확인하는 중이에요…</p>
          </section>
        ) : null}

        {routeReady &&
        emptyBoard &&
        !inviteLoading &&
        !loadingBoard &&
        !(inviteSlug && boardError) ? (
          <section className="card board-setup">
            <div className="card__head">
              <h3>내 사주부터 알려주세요</h3>
              <span className="card__sub">보드의 중심</span>
            </div>
            <p className="body">
              보드 한가운데에 내가 서고, 추가한 사람들이 궁합이 잘 맞는 순서대로 내
              주변에 놓여요.
            </p>

            <ProfilePicker
              compact
              current={setupBirth}
              label="저장한 사주에서 불러오기"
              onPick={(profile) => {
                setSetupName(profile.name);
                setSetupBirth({
                  gender: profile.gender,
                  calendar: profile.calendar,
                  leap: profile.leap,
                  year: profile.year,
                  month: profile.month,
                  day: profile.day,
                  timeIndex: profile.timeIndex,
                });
                startBoard({
                  name: profile.name,
                  gender: profile.gender,
                  calendar: profile.calendar,
                  leap: profile.leap,
                  year: profile.year,
                  month: profile.month,
                  day: profile.day,
                  timeIndex: profile.timeIndex,
                });
              }}
            />

            <div className="field field--tight">
              <label className="field__label" htmlFor="board-name">
                내 닉네임 <span className="field__opt">선택</span>
              </label>
              <input
                className="input"
                id="board-name"
                type="text"
                maxLength={12}
                placeholder="보드에 표시할 이름"
                value={setupName}
                onChange={(event) => setSetupName(event.target.value)}
              />
            </div>

            <BirthFields value={setupBirth} onChange={(patch) => setSetupBirth((prev) => ({ ...prev, ...patch }))} idPrefix="setup" />

            {filledFromRecent ? (
              <p className="hint hint--saved">
                이 탭에서 최근에 넣은 생년월일로 채워 뒀어요. 그대로 보드를 열어도 돼요.
              </p>
            ) : null}

            {prefilledSetup.current && mySaju ? (
              <p className="hint hint--saved">
                저장된 내 사주로 채워 뒀어요. 그대로 보드를 열어도 돼요.
              </p>
            ) : null}

            {setupError ? (
              <p className="form__error" role="alert">
                {setupError}
              </p>
            ) : null}

            <button className="btn btn--primary btn--full" type="button" onClick={() => startBoard()} disabled={!engine}>
              궁합 보드 열기 <span className="btn__arrow">→</span>
            </button>
            <p className="hint">
              입력한 생년월일은 이 브라우저에서 계산에 쓰고 주소에는 남기지 않아요. 보드를
              저장하면 서버(Supabase)에 보관되고, 초대 링크로 참여한 친구의 닉네임·생년월일도
              이 보드의 순위로 함께 저장돼요.
            </p>
            <InputPrivacyNote />
          </section>
        ) : emptyBoard || !routeReady ? null : (
          <>
            {!viewerIsOwner && guestOwner ? (
              <section className="card board-invited">
                <div className="card__head">
                  <h3>초대받은 보드예요</h3>
                  <span className="card__sub">로그인 없이 참여</span>
                </div>
                <p className="body">
                  <strong>{guestOwner.name || "친구"}</strong> 님이 보낸 궁합 초대
                  링크로 들어왔어요. 여기 보이는 건 {guestOwner.name || "친구"} 님의
                  보드이고, 내 사주는 아래에서 직접 넣습니다.
                </p>
                <p className="board-saved-note">
                  내 보드를 따로 만들고 싶으면 <a href="/board">내 궁합 보드 시작하기 →</a>
                </p>
              </section>
            ) : null}

            <section className="card board-hub">
              <div className="card__head">
                <h3>
                  궁합 지도 <span className="card__small">宮合 Map</span>
                </h3>
                <span className="card__sub">{people.length}명 참여</span>
              </div>

              <HubMap
                meName={center?.name ?? ""}
                dayGan={center?.dayGan ?? ""}
                animal={center?.animal ?? ""}
                emoji={center?.emoji ?? ""}
                people={ranked}
              />

              {viewerIsOwner ? (
                <ShareMenu
                  title={displayTitle}
                  description={`${owner?.name || "내"} 님과 내 궁합, 몇 위인지 확인해 봐!`}
                  getUrl={ensureInviteUrl}
                  buttonTitle="내 궁합 순위 보기"
                  summaryText={`${owner?.name || "내"} 님과 내 궁합 순위를 보고 있어요 💞\n달서당 궁합 줄세우기`}
                  label="초대 링크 공유"
                  variant="kakao"
                  size="md"
                  actions={["kakao", "link"]}
                  emptyNote="보드를 저장하면 카톡 초대 링크가 생겨요. 아래에서 로그인하고 저장해 주세요."
                  onNote={(message) => show(message)}
                  className="share-menu--full"
                />
              ) : (
                <p className="board-saved-note">
                  아래에서 내 닉네임과 생년월일을 넣으면 바로 순위에 참여돼요. 로그인은
                  필요 없어요.
                </p>
              )}

              {!boardId ? (
                <div className="board-save">
                  <p>
                    지금은 이 브라우저에만 저장돼요. 보드를 저장하면 친구가 링크로
                    들어와 자기 점수를 남길 수 있어요.
                  </p>
                  <button
                    className="btn btn--primary btn--sm"
                    type="button"
                    onClick={saveBoard}
                    disabled={savingBoard || authLoading}
                  >
                    {savingBoard ? "저장 중…" : "보드 저장하고 친구 초대하기"}
                  </button>
                </div>
              ) : viewerIsOwner ? (
                <p className="board-saved-note">
                  저장됨 · 초대 링크를 받은 친구는 자기 닉네임과 생년월일을 넣어 순위에
                  참여할 수 있어요.
                </p>
              ) : null}

              {promptSave ? (
                <div className="save-panel">
                  {!configured ? (
                    <>
                      <strong>보드 저장은 준비 중이에요</strong>
                      <p style={{ margin: "6px 0 0" }}>
                        지금은 이 브라우저에만 보관돼요. Supabase 연결 후 로그인하면
                        친구들과 함께 쓰는 보드로 저장됩니다.
                      </p>
                    </>
                  ) : (
                    <>
                      <strong>로그인하면 친구들과 함께 쓰는 보드가 돼요</strong>
                      <p style={{ margin: "6px 0 0" }}>
                        초대 링크를 받은 친구도 자기 점수를 남길 수 있어요.
                      </p>
                      <div className="save-panel__row">
                        <Link
            href={`/login?next=${encodeURIComponent(
              "/board" + (search ? `?${search}` : ""),
            )}`}
          >
                          카카오로 로그인 →
                        </Link>
                        <button className="link" type="button" onClick={() => setPromptSave(false)}>
                          닫기
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </section>

            <section className="card board-add">
              <div className="card__head">
                <h3>{viewerIsOwner ? "사람 추가" : "내 점수 확인하기"}</h3>
                <span className="card__sub">닉네임 + 생년월일</span>
              </div>
              <p className="body">
                {viewerIsOwner
                  ? "친구·연인·최애의 닉네임과 생년월일을 넣으면 궁합 점수와 케미 태그가 함께 나와요."
                  : "내 닉네임과 생년월일을 넣으면 이 보드에서 몇 위인지 바로 보여 드려요."}
              </p>

              <div className="field field--tight">
                <label className="field__label" htmlFor="add-name">
                  닉네임
                </label>
                <input
                  className="input"
                  id="add-name"
                  type="text"
                  maxLength={12}
                  placeholder="예: 지우, 우리 엄마, 단짝 친구"
                  value={addName}
                  onChange={(event) => setAddName(event.target.value)}
                />
              </div>

              <div className="field field--tight">
                <span className="field__label">관계</span>
                <div className="chips" role="group" aria-label="관계">
                  {RELATION_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`chip-select${addRelation === option.value ? " is-active" : ""}`}
                      aria-pressed={addRelation === option.value}
                      onClick={() => setAddRelation(option.value)}
                    >
                      <span aria-hidden="true">{option.emoji}</span> {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <BirthFields
                value={addBirth}
                onChange={(patch) => setAddBirth((prev) => ({ ...prev, ...patch }))}
                idPrefix="add"
              />

              <button
                className="btn btn--primary btn--full"
                type="button"
                onClick={addPerson}
                disabled={adding}
              >
                {adding
                  ? "궁합 계산 중…"
                  : viewerIsOwner
                    ? "보드에 추가하기"
                    : "내 순위 확인하기"}
                <span className="btn__arrow">→</span>
              </button>

              {viewerIsOwner && (!configured || !user) ? (
                <p className="hint">
                  로그인 없이도 순위는 볼 수 있어요. 로그인하면 이 기록이 보드에 남아
                  친구들과 함께 보입니다.
                </p>
              ) : null}
              {!viewerIsOwner ? (
                <p className="hint">
                  로그인 없이도 참여돼요. 입력한 생년월일은 궁합 점수 계산에만 쓰이고,
                  이 보드의 순위로 저장돼요.
                </p>
              ) : null}
            </section>

            {joinedPerson ? (
              <section className="card board-joined">
                <div className="card__head">
                  <h3>참여 완료!</h3>
                  <span className="card__sub">지금 {joinedRank}위</span>
                </div>
                <p className="body">
                  {center?.name || "친구"} 님과 {joinedPerson.nickname} 님의 궁합은{" "}
                  <strong>{joinedPerson.score}점</strong> · {joinedPerson.tag}. 이 보드에서{" "}
                  <strong>{joinedRank}위</strong>예요.
                </p>
                <button className="btn btn--primary btn--full" type="button" onClick={openMyBoard}>
                  내 궁합 보드도 만들기 <span className="btn__arrow">→</span>
                </button>
              </section>
            ) : null}

            <section className="board-rank">
              <div className="mypage-section__head">
                <h2>궁합 순위</h2>
                <span>높은 순 · {people.length}명</span>
              </div>
              <RankList
                people={ranked}
                onDelete={deletePerson}
                deletingKey={deletingKey}
                canDeletePerson={(person) => !person.serverId || Boolean(user)}
                showBirth={viewerIsOwner}
              />
              {!viewerIsOwner ? (
                <p className="hint" style={{ marginTop: 10 }}>
                  친구의 보드예요.{" "}
                  <button className="link" type="button" onClick={openMyBoard}>
                    내 궁합 보드도 만들기 →
                  </button>
                </p>
              ) : null}
            </section>

            {deepReportHref ? (
              <section className="kid-section" style={{ marginTop: 18 }}>
                <div className="kid-section__head">
                  <h2>심화 케미 리포트 · 무료</h2>
                  <p>1위 {ranked[0].nickname} 님과의 관계를 6장으로 풀어 드려요</p>
                </div>
                <button className="kid-wide-link" type="button" onClick={openDeepReport}>
                  <span className="kid-wide-link__emoji" aria-hidden="true">💞</span>
                  <span>
                    <b>{ranked[0].nickname} 님과 심화 궁합 보기</b>
                    <small>부딪히는 지점 · 오래 가는 법 · 함께할 때의 흐름</small>
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              </section>
            ) : null}

            <AdSlot variant="bottom" />
          </>
        )}

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}

export default function BoardApp() {
  return (
    <ToastProvider>
      <BoardScreen />
    </ToastProvider>
  );
}
