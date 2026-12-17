"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BirthFields from "@/components/board/BirthFields";
import DeleteSavedData from "@/components/auth/DeleteSavedData";
import { useSajuProfiles } from "@/components/auth/useSajuProfiles";
import { useToast } from "@/components/ui/Toast";
import { futureBirthMessage, validateBirth } from "@/lib/birth-validation";
import { saveSajuInput } from "@/lib/browser-session";
import { clearStoredSajuData } from "@/lib/local-saju-data";
import { timeOptionOf } from "@/lib/saju/time-options";
import {
  LOCAL_RETENTION_DAYS,
  PROFILE_MAX,
  PROFILE_TAGS,
  emptyProfileInput,
  profileToForm,
  setActiveProfileId,
  tagEmoji,
  tagLabel,
  type ProfileInput,
  type ProfileTag,
  type SajuProfile,
} from "@/lib/saju-profiles";

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

function birthSummary(profile: SajuProfile): string {
  const cal = profile.calendar === "lunar" ? `음력${profile.leap ? "(윤)" : ""}` : "양력";
  const date = `${profile.year}.${pad2(profile.month)}.${pad2(profile.day)}`;
  const time = profile.timeIndex >= 0 ? timeOptionOf(profile.timeIndex) : null;
  const timeText = time ? `${time.label} ${time.range}` : "시간 모름";
  const gender = profile.gender === "f" ? "여성" : profile.gender === "m" ? "남성" : null;
  return [cal, date, timeText, gender].filter(Boolean).join(" · ");
}

interface DraftState {
  open: boolean;
  id: string | null;
  value: ProfileInput;
}

const CLOSED: DraftState = { open: false, id: null, value: emptyProfileInput("self") };

/**
 * 사주 프로필 관리자 — 여러 사람(본인·연인·가족·친구)의 사주를 저장·수정·삭제하고,
 * 한 번에 불러와 계산합니다.
 */
export default function ProfileManager() {
  const router = useRouter();
  const { show } = useToast();
  const { profiles, loading, saving, storage, notice, save, remove, activate, clearLocal } =
    useSajuProfiles();

  const [draft, setDraft] = useState<DraftState>(CLOSED);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const remaining = Math.max(0, PROFILE_MAX - profiles.length);
  const account = storage === "account";

  const startNew = (relation: ProfileTag = "self") => {
    setError(null);
    setDraft({ open: true, id: null, value: emptyProfileInput(relation) });
  };

  const startEdit = (profile: SajuProfile) => {
    setError(null);
    setDraft({
      open: true,
      id: profile.id,
      value: {
        name: profile.name,
        relation: profile.relation,
        gender: profile.gender,
        calendar: profile.calendar,
        leap: profile.leap,
        year: profile.year,
        month: profile.month,
        day: profile.day,
        timeIndex: profile.timeIndex,
      },
    });
  };

  const closeDraft = () => {
    setDraft(CLOSED);
    setError(null);
  };

  const submit = async () => {
    const value = draft.value;
    if (!value.name.trim()) {
      setError("이름을 넣어 주세요. (예: 지우, 엄마)");
      return;
    }
    const invalid = validateBirth({
      calendar: value.calendar,
      leap: value.calendar === "lunar" ? value.leap : false,
      year: value.year,
      month: value.month,
      day: value.day,
    });
    if (invalid) {
      setError(invalid);
      return;
    }

    // 음력 → 양력 변환까지 확인해, 없는 날짜·아직 오지 않은 날짜를 막습니다.
    try {
      const { Saju, computeSaju } = await import("@/lib/saju");
      void Saju;
      const computed = computeSaju({
        name: value.name.trim(),
        gender: value.gender,
        calendar: value.calendar,
        leap: value.calendar === "lunar" ? value.leap : false,
        year: value.year,
        month: value.month,
        day: value.day,
        timeIndex: value.timeIndex,
      });
      const future = futureBirthMessage(computed.solar);
      if (future) {
        setError(future);
        return;
      }
    } catch {
      setError("생년월일을 계산하지 못했어요. 날짜를 다시 확인해 주세요.");
      return;
    }

    const result = await save(value, draft.id ?? undefined);
    if (!result.ok) {
      setError(result.message ?? "저장하지 못했어요.");
      return;
    }
    show(draft.id ? "프로필을 수정했어요" : `${value.name.trim()} 님의 사주를 저장했어요`);
    closeDraft();
  };

  const openSaju = (profile: SajuProfile) => {
    activate(profile.id);
    setActiveProfileId(profile.id);
    saveSajuInput(profileToForm(profile));
    router.push("/saju?start=run");
  };

  const openToday = (profile: SajuProfile) => {
    activate(profile.id);
    setActiveProfileId(profile.id);
    saveSajuInput(profileToForm(profile));
    router.push("/today?run=1");
  };

  const doDelete = async (profile: SajuProfile) => {
    const result = await remove(profile.id);
    setConfirmDelete(null);
    show(
      result.ok
        ? `${profile.name || tagLabel(profile.relation)} 프로필을 지웠어요`
        : result.message ?? "프로필을 지우지 못했어요",
    );
  };

  const doClearLocal = () => {
    const removed = clearLocal();
    clearStoredSajuData();
    setConfirmClear(false);
    show(
      removed
        ? `이 브라우저에 저장한 프로필 ${removed}개를 지웠어요`
        : "이 브라우저에 지울 프로필이 없었어요",
    );
  };

  const sorted = useMemo(
    () =>
      profiles.slice().sort((a, b) => {
        const rank = (profile: SajuProfile) => (profile.relation === "self" ? 0 : 1);
        if (rank(a) !== rank(b)) return rank(a) - rank(b);
        return Date.parse(b.savedAt) - Date.parse(a.savedAt);
      }),
    [profiles],
  );

  return (
    <div className="profiles">
      <div className="notice notice--info" id="profiles-storage">
        <p className="notice__title">
          <span className="notice__badge" aria-hidden="true">
            {loading ? "⏳" : account ? "🔐" : "🌙"}
          </span>
          {loading
            ? "저장한 사주를 확인하는 중이에요"
            : account
              ? `계정에 저장돼요 · 마지막 저장부터 ${LOCAL_RETENTION_DAYS}일 보관`
              : `이 브라우저에만 저장돼요 · ${LOCAL_RETENTION_DAYS}일 뒤 자동 삭제`}
        </p>
        <p>
          {loading ? (
            <>로그인 여부에 따라 저장 위치가 달라져요. 잠시만 기다려 주세요.</>
          ) : account ? (
            <>
              로그인한 계정에 저장되어 다른 기기에서도 불러올 수 있어요. 마지막 저장(또는 로그인)
              시점부터 {LOCAL_RETENTION_DAYS}일이 지나면 서버에서 자동으로 지워지고, 다른 사람
              계정에는 보이지 않아요.
            </>
          ) : (
            <>
              로그인하지 않아도 쓸 수 있고, 저장한 사주는 <b>이 브라우저 안에만</b> 남습니다. 서버로
              보내지 않으며, 저장한 날부터 {LOCAL_RETENTION_DAYS}일이 지나면 자동으로 지워져요. 바로
              지우려면 아래 <b>저장 삭제</b>를 눌러 주세요. 로그인하면 여러 기기에서 함께 쓸 수
              있어요.
            </>
          )}
        </p>
        {notice ? <p className="hint">{notice}</p> : null}
        <div className="profiles__storage-actions">
          {account ? (
            <DeleteSavedData variant="button" redirectTo="/" />
          ) : confirmClear ? (
            <div className="save-panel save-panel--danger" role="alert">
              <strong>이 브라우저에 저장한 사주를 모두 지울까요?</strong>
              <p>프로필과 최근 입력값이 바로 지워져요. 되돌릴 수 없어요.</p>
              <div className="save-panel__row">
                <button className="btn btn--danger btn--sm" type="button" onClick={doClearLocal}>
                  모두 지우기
                </button>
                <button className="link" type="button" onClick={() => setConfirmClear(false)}>
                  취소
                </button>
              </div>
            </div>
          ) : (
            <button
              className="btn btn--line btn--sm"
              type="button"
              onClick={() => setConfirmClear(true)}
            >
              저장 삭제
            </button>
          )}
        </div>
      </div>

      <div className="profiles__head">
        <h2>
          저장한 사주 <span>{profiles.length}명</span>
        </h2>
        <div className="profiles__head-actions">
          <button className="btn btn--soft btn--sm" type="button" onClick={() => startNew("family")}>
            + 가족
          </button>
          <button className="btn btn--primary btn--sm" type="button" onClick={() => startNew("self")}>
            + 새 프로필
          </button>
        </div>
      </div>

      {draft.open ? (
        <section className="card profiles__form" aria-label="사주 프로필 입력">
          <div className="card__head">
            <h3>{draft.id ? "프로필 수정" : "새 사주 프로필"}</h3>
            <span className="card__sub">이 브라우저에만 쓰는 이름이에요</span>
          </div>

          <div className="field field--tight">
            <label className="field__label" htmlFor="profile-name">
              이름 <span className="field__opt">필수</span>
            </label>
            <input
              className="input"
              id="profile-name"
              type="text"
              maxLength={12}
              autoComplete="off"
              placeholder="예: 지우, 엄마, 민준"
              value={draft.value.name}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, value: { ...prev.value, name: event.target.value } }))
              }
            />
          </div>

          <div className="field field--tight">
            <span className="field__label">관계</span>
            <div className="tag-row" role="group" aria-label="관계">
              {PROFILE_TAGS.map((tag) => (
                <button
                  key={tag.value}
                  type="button"
                  className={`tag-chip${draft.value.relation === tag.value ? " is-active" : ""}`}
                  aria-pressed={draft.value.relation === tag.value}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, value: { ...prev.value, relation: tag.value } }))
                  }
                >
                  <span aria-hidden="true">{tag.emoji}</span> {tag.label}
                </button>
              ))}
            </div>
            {draft.value.relation === "self" ? (
              <p className="field__hint">본인 사주는 홈 화면의 오늘 내 운세와 알림에 쓰여요.</p>
            ) : null}
          </div>

          <BirthFields
            value={draft.value}
            onChange={(patch) =>
              setDraft((prev) => ({ ...prev, value: { ...prev.value, ...patch } }))
            }
            idPrefix="profile"
          />

          {error ? (
            <p className="form__error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="profiles__form-actions">
            <button
              className="btn btn--primary btn--full"
              type="button"
              onClick={() => void submit()}
              disabled={saving}
            >
              {saving ? "저장 중…" : draft.id ? "수정 저장" : "이 사주 저장"} <span className="btn__arrow">→</span>
            </button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={closeDraft}>
              취소
            </button>
          </div>
          <p className="hint">
            입력한 생년월일은 계산에만 쓰고 주소(링크)에는 남기지 않아요. {account ? "로그인 계정에" : "이 브라우저에"}{" "}
            {LOCAL_RETENTION_DAYS}일 보관한 뒤 자동으로 지워집니다.
          </p>
        </section>
      ) : null}

      {loading ? (
        <p className="profiles__loading">저장한 사주를 불러오는 중이에요…</p>
      ) : sorted.length === 0 ? (
        <div className="empty-state profiles__empty">
          아직 저장한 사주가 없어요.
          <br />
          내 사주를 저장해 두면 홈 화면에 오늘의 운세가 뜨고, 가족·연인 사주도 한 번에 불러올 수
          있어요.
          <div className="profiles__empty-cta">
            <button className="btn btn--primary btn--sm" type="button" onClick={() => startNew("self")}>
              내 사주 저장하기
            </button>
            <Link className="btn btn--soft btn--sm" href="/saju?start=form" prefetch={false}>
              사주 먼저 보기
            </Link>
          </div>
        </div>
      ) : (
        <ul className="profile-list">
          {sorted.map((profile) => (
            <li className="profile-card" key={profile.id}>
              <div className="profile-card__top">
                <span className="profile-card__emoji" aria-hidden="true">
                  {tagEmoji(profile.relation)}
                </span>
                <div className="profile-card__title">
                  <b>{profile.name || tagLabel(profile.relation)}</b>
                  <span className={`profile-card__tag profile-card__tag--${profile.relation}`}>
                    {tagLabel(profile.relation)}
                  </span>
                </div>
                <span className="profile-card__days">{profile.daysLeft}일 남음</span>
              </div>

              <p className="profile-card__birth">{birthSummary(profile)}</p>

              <div className="profile-card__actions">
                <button className="btn btn--primary btn--sm" type="button" onClick={() => openSaju(profile)}>
                  사주 보기
                </button>
                <button className="btn btn--soft btn--sm" type="button" onClick={() => openToday(profile)}>
                  오늘 운세
                </button>
                <button className="link" type="button" onClick={() => startEdit(profile)}>
                  수정
                </button>
                {confirmDelete === profile.id ? (
                  <span className="profile-card__confirm">
                    지울까요?
                    <button className="btn--danger" type="button" onClick={() => void doDelete(profile)}>
                      지우기
                    </button>
                    <button className="link" type="button" onClick={() => setConfirmDelete(null)}>
                      취소
                    </button>
                  </span>
                ) : (
                  <button className="link" type="button" onClick={() => setConfirmDelete(profile.id)}>
                    삭제
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="profiles__foot">
        <p className="hint">
          {account
            ? "계정에는 인원 제한 없이 저장할 수 있어요(마지막 저장부터 30일 보관)."
            : remaining > 0
              ? `이 브라우저에는 ${remaining}명 더 저장할 수 있어요.`
              : `이 브라우저 저장은 ${PROFILE_MAX}명까지예요. 쓰지 않는 프로필을 지우고 새로 저장해 주세요.`}
        </p>
        <Link className="btn btn--soft btn--sm" href="/settings" prefetch={false}>
          ⏰ 오늘의 운세 알림 설정
        </Link>
      </div>
    </div>
  );
}
