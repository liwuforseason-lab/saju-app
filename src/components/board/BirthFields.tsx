"use client";

import { useMemo } from "react";
import BirthTimeInput from "@/components/birth/BirthTimeInput";
import { YEAR_MIN } from "@/lib/form";
import { seoulToday } from "@/lib/seoul-date";
import { daysInSolarMonth } from "@/lib/birth-validation";
import type { NormalizedBirth } from "@/lib/validation";

export type BirthValue = Pick<
  NormalizedBirth,
  "gender" | "calendar" | "leap" | "year" | "month" | "day" | "timeIndex"
>;

export const EMPTY_BIRTH: BirthValue = {
  gender: "n",
  calendar: "solar",
  leap: false,
  year: 0,
  month: 0,
  day: 0,
  timeIndex: -1,
};

interface Props {
  value: BirthValue;
  onChange: (patch: Partial<BirthValue>) => void;
  idPrefix?: string;
  /** 시간 입력 칸 이름 (예: '상대방 태어난 시간') */
  timeLabel?: string;
}

/** 닉네임을 제외한 생년월일 입력 (보드의 '나' 설정·참여자 추가·오늘의 운세·리포트 공용) */
export default function BirthFields({ value, onChange, idPrefix = "bf", timeLabel }: Props) {
  const lunar = value.calendar === "lunar";
  const maxDay = !value.year || !value.month
    ? 31
    : lunar
      ? 30
      : daysInSolarMonth(value.year, value.month);
  const dayInvalid = value.day > 0 && value.day > maxDay;

  const years = useMemo(() => {
    const lastYear = seoulToday().year;
    const list: number[] = [];
    for (let y = lastYear; y >= YEAR_MIN; y -= 1) list.push(y);
    return list;
  }, []);

  return (
    <div className="birth-fields">
      <div className="field field--tight">
        <span className="field__label">성별</span>
        <div className="segmented segmented--3" role="group" aria-label="성별">
          {(
            [
              { value: "n", label: "선택 안 함" },
              { value: "f", label: "여성" },
              { value: "m", label: "남성" },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              className={`segmented__item${value.gender === option.value ? " is-active" : ""}`}
              aria-pressed={value.gender === option.value}
              onClick={() => onChange({ gender: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field field--tight">
        <span className="field__label">달력 기준</span>
        <div className="segmented segmented--2" role="group" aria-label="달력 기준">
          <button
            type="button"
            className={`segmented__item${value.calendar === "solar" ? " is-active" : ""}`}
            aria-pressed={value.calendar === "solar"}
            onClick={() => onChange({ calendar: "solar", leap: false })}
          >
            양력
          </button>
          <button
            type="button"
            className={`segmented__item${value.calendar === "lunar" ? " is-active" : ""}`}
            aria-pressed={value.calendar === "lunar"}
            onClick={() => onChange({ calendar: "lunar" })}
          >
            음력
          </button>
        </div>
        {lunar ? (
          <label className="checkline">
            <input
              type="checkbox"
              checked={value.leap}
              onChange={(event) => onChange({ leap: event.target.checked })}
            />
            <span>윤달에 태어났어요</span>
          </label>
        ) : null}
      </div>

      <div className="field field--tight">
        <span className="field__label">생년월일</span>
        <div className="date-row">
          <div className="select-wrap">
            <select
              className="select"
              aria-label="태어난 해"
              id={`${idPrefix}-year`}
              value={value.year}
              onChange={(event) => onChange({ year: Number(event.target.value) })}
            >
              <option value={0}>연도</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <span className="select-suffix">년</span>
          </div>
          <div className="select-wrap">
            <select
              className="select"
              aria-label="태어난 달"
              id={`${idPrefix}-month`}
              value={value.month}
              onChange={(event) => onChange({ month: Number(event.target.value) })}
            >
              <option value={0}>월</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
            <span className="select-suffix">월</span>
          </div>
          <div className="select-wrap">
            <select
              className="select"
              aria-label="태어난 날"
              id={`${idPrefix}-day`}
              value={value.day}
              disabled={!value.year || !value.month}
              aria-invalid={dayInvalid || undefined}
              onChange={(event) => onChange({ day: Number(event.target.value) })}
            >
              <option value={0}>일</option>
              {Array.from({ length: maxDay }, (_, i) => i + 1).map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
              {dayInvalid ? (
                <option value={value.day}>{value.day}일 (없는 날짜)</option>
              ) : null}
            </select>
            <span className="select-suffix">일</span>
          </div>
        </div>
        {dayInvalid ? (
          <p className="field__hint field__hint--warn" role="alert">
            {lunar
              ? `음력 ${value.month}월은 ${maxDay}일까지 있어요.`
              : `${value.month}월 ${value.day}일은 달력에 없는 날짜예요. ${value.month}월은 ${maxDay}일까지 있어요.`}
          </p>
        ) : null}
      </div>

      <div className="field field--tight">
        <BirthTimeInput
          value={value.timeIndex}
          onChange={(timeIndex) => onChange({ timeIndex })}
          idPrefix={`${idPrefix}-time`}
          label={timeLabel ?? "태어난 시간"}
        />
      </div>
    </div>
  );
}
