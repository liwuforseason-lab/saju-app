"use client";

import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import InputPrivacyNote from "@/components/site/InputPrivacyNote";
import { TIME_OPTIONS } from "@/lib/saju/time-options";
import { YEAR_MIN, type FormState } from "@/lib/form";
import { seoulToday } from "@/lib/seoul-date";
import { daysInSolarMonth } from "@/lib/birth-validation";

interface FormScreenProps {
  form: FormState;
  onChange: (patch: Partial<FormState>) => void;
  onSubmit: () => void;
  onBack: () => void;
  error: string | null;
  busy: boolean;
  /** 로그인한 계정에 저장된 '내 사주'가 있으면 이름(없으면 빈 문자열). */
  savedName?: string | null;
}

function daysInMonth(year: number, month: number, lunar: boolean): number {
  if (!year || !month) return 31;
  if (lunar) return 30;
  return daysInSolarMonth(year, month);
}

export default function FormScreen({
  form,
  onChange,
  onSubmit,
  onBack,
  error,
  busy,
  savedName = null,
}: FormScreenProps) {
  const { show } = useToast();

  const lunar = form.calendar === "lunar";
  const maxDay = useMemo(
    () => daysInMonth(form.year, form.month, lunar),
    [form.year, form.month, lunar],
  );
  // 달을 바꿔 없는 날짜가 되면 값을 임의로 바꾸지 않고, 이유를 보여 주고 제출을 막습니다.
  const dayInvalid =
    form.year > 0 && form.month > 0 && form.day > 0 && form.day > maxDay;


  // 윤달 체크: 실제로 그 달에 윤달이 없으면 해제
  useEffect(() => {
    if (!(form.calendar === "lunar" && form.leap)) return;
    let alive = true;
    import("@/lib/saju")
      .then(({ hasLeapMonth }) => {
        if (!alive) return;
        if (!hasLeapMonth(form.year, form.month)) {
          onChange({ leap: false });
          show("이 달에는 윤달이 없어요. 윤달 선택을 해제했어요.");
        }
      })
      .catch(() => {
        /* 엔진 로드 실패 시 제출 단계에서 다시 검증합니다. */
      });
    return () => {
      alive = false;
    };
  }, [form.calendar, form.leap, form.year, form.month, onChange, show]);

  const years = useMemo(() => {
    const lastYear = seoulToday().year;
    const list: number[] = [];
    for (let y = lastYear; y >= YEAR_MIN; y -= 1) list.push(y);
    return list;
  }, []);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const days = useMemo(
    () => Array.from({ length: maxDay }, (_, i) => i + 1),
    [maxDay],
  );
  const selectedYears = form.year > 0 ? form.year : 0;

  const genderOptions: { value: FormState["gender"]; label: string }[] = [
    { value: "n", label: "선택 안 함" },
    { value: "f", label: "여성" },
    { value: "m", label: "남성" },
  ];

  return (
    <section className="screen is-active" id="screen-form" data-screen="form">
      <div className="screen-head">
        <button className="icon-btn" type="button" aria-label="뒤로" onClick={onBack}>
          ←
        </button>
        <div>
          <p className="kicker">STEP 1</p>
          <h2>태어난 순간을 알려주세요</h2>
        </div>
      </div>

      <form
        className="card form"
        id="sajuForm"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {savedName !== null ? (
          <p className="hint hint--saved">
            저장된 내 사주로 채워 뒀어요. 그대로 <b>사주 풀어보기</b>를 누르면 돼요.
          </p>
        ) : null}

        <div className="field">
          <label className="field__label" htmlFor="nameInput">
            이름 <span className="field__opt">선택</span>
          </label>          <input
            className="input"
            type="text"
            id="nameInput"
            maxLength={12}
            placeholder="결과에 이름을 넣어드려요"
            autoComplete="off"
            value={form.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </div>

        <div className="field">
          <span className="field__label">
            성별 <span className="field__opt">운세 해석에 사용</span>
          </span>
          <div className="segmented segmented--3" role="group" aria-label="성별">
            {genderOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented__item${form.gender === option.value ? " is-active" : ""}`}
                aria-pressed={form.gender === option.value}
                onClick={() => onChange({ gender: option.value })}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field__label">달력 기준</span>
          <div className="segmented segmented--2" role="group" aria-label="달력 기준">
            <button
              type="button"
              className={`segmented__item${form.calendar === "solar" ? " is-active" : ""}`}
              aria-pressed={form.calendar === "solar"}
              onClick={() => onChange({ calendar: "solar", leap: false })}
            >
              양력
            </button>
            <button
              type="button"
              className={`segmented__item${form.calendar === "lunar" ? " is-active" : ""}`}
              aria-pressed={form.calendar === "lunar"}
              onClick={() => onChange({ calendar: "lunar" })}
            >
              음력
            </button>
          </div>
          {lunar ? (
            <label className="checkline" id="leapWrap">
              <input
                type="checkbox"
                id="leapInput"
                checked={form.leap}
                onChange={(event) => onChange({ leap: event.target.checked })}
              />
              <span>윤달(閏月)에 태어났어요</span>
            </label>
          ) : null}
        </div>

        <div className="field">
          <span className="field__label" id="birthLabel">
            {lunar ? "음력 생년월일" : "생년월일"}
          </span>
          <div className="date-row">
            <div className="select-wrap">
              <select
                className="select"
                id="yearSelect"
                aria-label="태어난 해"
                value={selectedYears}
                onChange={(event) =>
                  onChange({ year: Number(event.target.value) })
                }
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
                id="monthSelect"
                aria-label="태어난 달"
                value={form.month > 0 ? form.month : 0}
                onChange={(event) =>
                  onChange({ month: Number(event.target.value) })
                }
              >
                <option value={0}>월</option>
                {months.map((month) => (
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
                id="daySelect"
                aria-label="태어난 날"
                value={form.day}
                aria-invalid={dayInvalid || undefined}
                disabled={!form.year || !form.month}
                onChange={(event) => onChange({ day: Number(event.target.value) })}
              >
                <option value={0}>일</option>
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
                {dayInvalid ? (
                  <option value={form.day}>{form.day}일 (없는 날짜)</option>
                ) : null}
              </select>
              <span className="select-suffix">일</span>
            </div>
          </div>
          {dayInvalid ? (
            <p className="field__hint field__hint--warn" role="alert">
              {lunar
                ? `음력 ${form.month}월은 ${maxDay}일까지 있어요. ${form.day}일은 선택할 수 없어요.`
                : `${form.month}월 ${form.day}일은 달력에 없는 날짜예요. ${form.month}월은 ${maxDay}일까지 있어요.`}
            </p>
          ) : null}
          <p className="field__hint" id="dateHint">
            {lunar
              ? `음력은 1900~올해까지 · 윤달은 위에서 선택해 주세요. (음력 ${form.month || "?"}월은 최대 ${maxDay}일)`
              : `1900년 ~ 올해(${seoulToday().year}년)까지 볼 수 있어요. 오늘 이후 날짜는 볼 수 없어요.`}
          </p>
        </div>

        <div className="field">
          <span className="field__label">
            태어난 시간 <span className="field__opt">모르면 ‘모름’</span>
          </span>
          <div className="time-grid" id="timeGrid" role="group" aria-label="태어난 시간">
            {TIME_OPTIONS.map((option) => {
              const active = form.timeIndex === option.index;
              return (
                <button
                  key={option.index}
                  type="button"
                  className={`time-chip${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() => onChange({ timeIndex: option.index })}
                >
                  {option.label}
                  <small>{option.range}</small>
                </button>
              );
            })}
            <button
              type="button"
              className={`time-chip time-chip--unknown${form.timeIndex === -1 ? " is-active" : ""}`}
              aria-pressed={form.timeIndex === -1}
              onClick={() => onChange({ timeIndex: -1 })}
            >
              모름
              <small>시주 없이 풀이</small>
            </button>
          </div>
        </div>

        <button
          className="btn btn--primary btn--full"
          type="submit"
          disabled={busy}
        >
          {busy ? "여덟 글자를 세우는 중…" : "사주 풀어보기"}
          <span className="btn__arrow">→</span>
        </button>
        {error ? (
          <p className="form__error" id="formError" role="alert">
            {error}
          </p>
        ) : null}

        <details className="details">
          <summary>계산 기준 보기</summary>
          <ul>
            <li>
              년주·월주는 <strong>절기(입춘·경칩 등)</strong> 기준으로 바뀌어요. 한 해의
              시작도 1월 1일이 아니라 <strong>입춘</strong>이라, 1~2월 초생은 해의
              기둥이 달라질 수 있어요.
            </li>
            <li>
              일주는 <strong>자정 00:00</strong>에 바뀝니다. 자시(子時)는 23:00~01:00지만
              달서당은 <strong>자정 기준</strong>으로 계산해, 23시대 출생도 그날의 일주를
              씁니다. (자시를 다음 날로 보는 기준은 채택하지 않았어요)
            </li>
            <li>
              출생시간은 2시간 단위 시진으로 넣고, 계산에는 각 시진의 가운데 시각을
              씁니다. (예: 오시 11~13시 → 12시)
            </li>
            <li>
              음력은 <strong>한국천문연구원(KARI) 기준 한국 음력</strong>으로 양력
              변환한 뒤 계산하고, 윤달이면 윤달 표시를 함께 확인해요.
            </li>
            <li>태어난 시간을 모르면 시주를 제외한 6글자로 풀이해요.</li>
          </ul>
        </details>

        <InputPrivacyNote />
      </form>
    </section>
  );
}
