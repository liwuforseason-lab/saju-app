"use client";

import Link from "next/link";
import { useSajuProfiles } from "@/components/auth/useSajuProfiles";
import {
  profileBirthKey,
  profileToForm,
  tagEmoji,
  tagLabel,
  type SajuProfile,
} from "@/lib/saju-profiles";

interface CurrentBirth {
  calendar: string;
  leap: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex: number;
  gender: string;
}

interface Props {
  /** 프로필을 고르면 그 사주로 채우고 바로 계산합니다. */
  onPick: (profile: SajuProfile) => void;
  /** 지금 입력 칸에 들어 있는 생년월일 (같은 프로필이면 강조) */
  current?: CurrentBirth | null;
  /** 위에 붙는 짧은 이름 */
  label?: string;
  /** 좁은 영역(폼 안)에서 쓰는 모양 */
  compact?: boolean;
}

/**
 * 저장한 사주 프로필 칩 — 누르면 한 번에 그 사람의 사주로 계산합니다.
 * 저장한 프로필이 없으면 방해하지 않는 한 줄 안내만 보여 줍니다.
 */
export default function ProfilePicker({ onPick, current, label = "저장한 사주에서 불러오기", compact = false }: Props) {
  const { profiles, loading, activate } = useSajuProfiles();

  if (loading && profiles.length === 0) {
    return (
      <div className={`profile-picker${compact ? " profile-picker--compact" : ""}`} aria-busy="true">
        <span className="profile-picker__skeleton" aria-hidden="true" />
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <p className={`profile-picker__empty${compact ? " profile-picker__empty--compact" : ""}`}>
        내 사주와 가족·연인 사주를 한 번 저장해 두면, 다음부터는 누르기만 하면 돼요.{" "}
        <Link href="/profiles" prefetch={false}>
          사주 프로필 만들기 →
        </Link>
      </p>
    );
  }

  const currentKey = current && current.year > 0 ? profileBirthKey(current) : null;

  return (
    <div className={`profile-picker${compact ? " profile-picker--compact" : ""}`}>
      {label ? (
        <span className="profile-picker__label">
          {label}
          <Link className="profile-picker__manage" href="/profiles" prefetch={false}>
            관리
          </Link>
        </span>
      ) : null}
      <div className="profile-picker__row" role="group" aria-label="저장한 사주 프로필">
        {profiles.map((profile) => {
          const selected = currentKey !== null && profileBirthKey(profile) === currentKey;
          const form = profileToForm(profile);
          return (
            <button
              key={profile.id}
              type="button"
              className={`profile-chip${selected ? " is-active" : ""}`}
              aria-pressed={selected}
              title={`${tagLabel(profile.relation)} · ${form.calendar === "lunar" ? "음력" : "양력"} ${form.year}.${form.month}.${form.day}`}
              onClick={() => {
                activate(profile.id);
                onPick(profile);
              }}
            >
              <span className="profile-chip__emoji" aria-hidden="true">
                {tagEmoji(profile.relation)}
              </span>
              <span className="profile-chip__name">{profile.name || tagLabel(profile.relation)}</span>
              <span className="profile-chip__tag">{tagLabel(profile.relation)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
