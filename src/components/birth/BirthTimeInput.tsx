"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  TIME_BANDS,
  TIME_INPUT_MODE_KEY,
  TIME_MODES,
  TIME_OPTIONS,
  bandToHint,
  clockLabel,
  clockToTimeIndex,
  timeIndexToClock,
  type TimeInputMode,
} from "@/lib/saju/time-options";

interface Props {
  /** 0~11 = 자시~해시, -1 = 모름 */
  value: number;
  onChange: (timeIndex: number) => void;
  /** 화면마다 다른 id (label 연결용) */
  idPrefix?: string;
  /** 입력 칸 이름 (기본: 태어난 시간) */
  label?: string;
  /** 보드처럼 좁은 영역에서 쓸 때 */
  compact?: boolean;
}

function readMode(): TimeInputMode | null {
  try {
    const raw = window.sessionStorage.getItem(TIME_INPUT_MODE_KEY);
    if (raw === "sijin" || raw === "clock" || raw === "band" || raw === "unknown") return raw;
  } catch {
    /* 무시 */
  }
  return null;
}

function writeMode(mode: TimeInputMode): void {
  try {
    window.sessionStorage.setItem(TIME_INPUT_MODE_KEY, mode);
  } catch {
    /* 무시 */
  }
}

const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

/**
 * 출생시간 입력 — 모든 사주 화면(`/saju`·`/today`·`/board`·`/report`)이 함께 쓰는 하나의 컴포넌트.
 *
 * 네 가지 방식으로 넣을 수 있고, 어떤 방식이든 계산에 쓰는 값은 시진 index 하나입니다.
 *  ① 시진 선택(자시~해시)  ② 오전·오후 시·분 직접 입력  ③ 대략 시간대(새벽·아침·낮·저녁·밤)  ④ 시간 모름
 * ③·②는 "어느 시진으로 바뀌는지"를 화면에 함께 적어, 결과가 왜 그렇게 나왔는지 알 수 있게 합니다.
 */
export default function BirthTimeInput({
  value,
  onChange,
  idPrefix = "time",
  label = "태어난 시간",
  compact = false,
}: Props) {
  const [mode, setMode] = useState<TimeInputMode>(value < 0 ? "unknown" : "sijin");
  /** 사용자가 직접 고른 방식인지 (다른 화면에서 값을 채워 올 때만 자동으로 맞춥니다) */
  const modeTouched = useRef(false);

  // 화면을 옮겨 와도 마지막으로 고른 입력 방식을 그대로 씁니다(값이 아니라 방식만 기억).
  useEffect(() => {
    const saved = readMode();
    if (saved) {
      setMode(saved === "unknown" && value >= 0 ? "sijin" : saved);
    }
    // 처음 한 번만 복원합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 다른 화면에서 채워 온 값(내 사주·최근 입력)이 있으면 시진 화면으로 보여 줍니다.
  useEffect(() => {
    if (!modeTouched.current && value >= 0 && mode === "unknown") setMode("sijin");
  }, [value, mode]);

  const changeMode = (next: TimeInputMode) => {
    modeTouched.current = true;
    setMode(next);
    writeMode(next);
    if (next === "unknown" && value >= 0) onChange(-1);
  };

  const clock = useMemo(() => timeIndexToClock(value >= 0 ? value : 12), [value]);
  /** 시·분 칸에서 직접 고른 분(없으면 시진 가운데 시각의 분) */
  const [minuteOverride, setMinuteOverride] = useState<number | null>(null);
  const minute = minuteOverride ?? clock.minute;
  const hour24 = clock.hour24;
  const am = hour24 < 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  // 시각을 바꾸면 시진 index 로 바꿔 올립니다.
  const setClock = (nextAm: boolean, nextHour12: number, nextMinute: number) => {
    const hour = (nextHour12 % 12) + (nextAm ? 0 : 12);
    setMinuteOverride(nextMinute);
    onChange(clockToTimeIndex(hour));
  };

  const selected = value >= 0 ? TIME_OPTIONS[value] : null;
  const band = mode === "band" ? TIME_BANDS.find((item) => item.index === value) ?? null : null;

  return (
    <div className={`btime${compact ? " btime--compact" : ""}`}>
      <div className="btime__head">
        <span className="btime__label" id={`${idPrefix}-label`}>
          {label}
        </span>
        <div className="btime__modes" role="tablist" aria-label={`${label} 입력 방식`}>
          {TIME_MODES.map((item) => (
            <button
              key={item.mode}
              type="button"
              role="tab"
              id={`${idPrefix}-mode-${item.mode}`}
              aria-selected={mode === item.mode}
              className={`btime__mode${mode === item.mode ? " is-active" : ""}`}
              onClick={() => changeMode(item.mode)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ① 시진 선택 */}
      {mode === "sijin" ? (
        <div className="time-grid" role="group" aria-labelledby={`${idPrefix}-label`}>
          {TIME_OPTIONS.map((option) => {
            const active = value === option.index;
            return (
              <button
                key={option.index}
                type="button"
                className={`time-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => onChange(option.index)}
              >
                {option.label}
                <small>{option.range}</small>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* ② 오전·오후 시·분 */}
      {mode === "clock" ? (
        <div className="btime__clock">
          <div className="segmented segmented--2" role="group" aria-label="오전 오후">
            <button
              type="button"
              className={`segmented__item${am ? " is-active" : ""}`}
              aria-pressed={am}
              onClick={() => setClock(true, hour12, minute)}
            >
              오전
            </button>
            <button
              type="button"
              className={`segmented__item${!am ? " is-active" : ""}`}
              aria-pressed={!am}
              onClick={() => setClock(false, hour12, minute)}
            >
              오후
            </button>
          </div>
          <div className="btime__clock-row">
            <div className="select-wrap">
              <select
                className="select"
                aria-label="태어난 시"
                id={`${idPrefix}-hour`}
                value={hour12}
                onChange={(event) => setClock(am, Number(event.target.value), minute)}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span className="select-suffix">시</span>
            </div>
            <div className="select-wrap">
              <select
                className="select"
                aria-label="태어난 분"
                id={`${idPrefix}-minute`}
                value={minute}
                onChange={(event) => setClock(am, hour12, Number(event.target.value))}
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m < 10 ? `0${m}` : m}
                  </option>
                ))}
              </select>
              <span className="select-suffix">분</span>
            </div>
          </div>
          <p className="btime__hint" role="status">
            {selected
              ? `${clockLabel(hour24, minute)} → ${selected.label}(${selected.range})로 계산해요.`
              : "시각을 고르면 어느 시진으로 계산되는지 알려 드려요."}
          </p>
        </div>
      ) : null}

      {/* ③ 대략 시간대 */}
      {mode === "band" ? (
        <div className="btime__bands">
          <div className="btime__band-row" role="group" aria-labelledby={`${idPrefix}-label`}>
            {TIME_BANDS.map((item) => {
              const active = value === item.index;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`time-chip${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() => onChange(item.index)}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  {item.label}
                  <small>{item.range}</small>
                </button>
              );
            })}
          </div>
          <p className="btime__hint" role="status">
            {band
              ? `${bandToHint(band)}으로 계산해요. 정확한 시각을 알면 ‘시·분으로 넣기’가 더 촘촘해요.`
              : "대략 시간대를 고르면 그 시간대의 가운데 시각이 든 시진으로 계산해요."}
          </p>
        </div>
      ) : null}

      {/* ④ 시간 모름 */}
      {mode === "unknown" ? (
        <button
          type="button"
          className={`time-chip time-chip--unknown${value < 0 ? " is-active" : ""}`}
          aria-pressed={value < 0}
          onClick={() => onChange(-1)}
        >
          출생시간 모름
          <small>임의의 시간을 넣지 않고 시주를 뺀 6글자로 풀이해요</small>
        </button>
      ) : null}
    </div>
  );
}
