"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

/**
 * 결과 화면의 한 항목(접기·펼치기).
 * - 헤더(제목 + 요약)가 곧 접기 버튼입니다.
 * - '전체 펼치기 / 전체 접기'는 ResultScreen 이 신호를 보내 모든 항목을 한 번에 바꿉니다.
 */
interface ViewControl {
  /** null = 아직 전체 지정 전 */
  openAll: boolean | null;
  /** 전체 지정이 일어날 때마다 1씩 증가 (각 항목이 같은 신호를 받습니다) */
  signal: number;
}

const SectionContext = createContext<ViewControl>({ openAll: null, signal: 0 });

export function SectionProvider({
  openAll,
  signal,
  children,
}: ViewControl & { children: ReactNode }) {
  return (
    <SectionContext.Provider value={{ openAll, signal }}>{children}</SectionContext.Provider>
  );
}

/** 목차에서 특정 항목을 눌렀을 때 그 항목을 펼치도록 알리는 이벤트 이름 */
export const OPEN_SECTION_EVENT = "dalseodang:open-section";

export function requestOpenSection(id: string): void {
  try {
    window.dispatchEvent(new CustomEvent(OPEN_SECTION_EVENT, { detail: id }));
  } catch {
    /* 무시 */
  }
}

interface SectionProps {
  id: string;
  title: ReactNode;
  sub?: ReactNode;
  /** 제목 줄 오른쪽에 붙는 요소 (칩 등) */
  aside?: ReactNode;
  /** 이 항목만 기본으로 접어 둘지 */
  defaultOpen?: boolean;
  /** 항목을 감싸는 카드에 추가할 클래스 (card--reading 등) */
  className?: string;
  /** 카드 대신 배경 없는 블록으로 보여 줄 때 */
  plain?: boolean;
  children: ReactNode;
}

export default function Section({
  id,
  title,
  sub,
  aside,
  defaultOpen = true,
  className,
  plain = false,
  children,
}: SectionProps) {
  const { openAll, signal } = useContext(SectionContext);
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (openAll !== null) setOpen(openAll);
  }, [signal, openAll]);

  // 목차에서 이 항목을 누르면 펼쳐서 보여 줍니다.
  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === id) setOpen(true);
    };
    window.addEventListener(OPEN_SECTION_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SECTION_EVENT, onOpen);
  }, [id]);

  const bodyId = `${id}-body`;

  return (
    <section
      id={id}
      className={`rcard${plain ? " rcard--plain" : " card"}${open ? "" : " is-collapsed"}${
        className ? ` ${className}` : ""
      } reveal`}
    >
      <div className="rcard__head card__head">
        <button
          type="button"
          className="rcard__toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="rcard__title">
            <span className="rcard__h">{title}</span>
            {sub ? <span className="rcard__sub">{sub}</span> : null}
          </span>
          <span className="rcard__chev" aria-hidden="true">
            {open ? "▴" : "▾"}
          </span>
        </button>
        {aside ? <div className="rcard__aside">{aside}</div> : null}
      </div>

      <div className="rcard__body" id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
