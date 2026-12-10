"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { saveSajuDraft } from "@/lib/browser-session";
import type { FormState } from "@/lib/form";

interface Input {
  name?: string;
  gender?: string;
  calendar?: string;
  leap?: boolean;
  year: number;
  month: number;
  day: number;
  timeIndex?: number;
}

interface Props {
  input: Input;
  href?: string;
  className?: string;
  children: ReactNode;
}

/**
 * 보관함에서 '다시 보기'로 이동할 때 쓰는 링크.
 * 생년월일을 주소에 붙이지 않고, 이 탭의 브라우저 상태(sessionStorage)로만 넘깁니다.
 */
export default function ResumeLink({ input, href = "/saju", className, children }: Props) {
  const form: FormState = {
    name: (input.name ?? "").slice(0, 12),
    gender: input.gender === "m" ? "m" : input.gender === "f" ? "f" : "n",
    calendar: input.calendar === "lunar" ? "lunar" : "solar",
    leap: input.calendar === "lunar" && Boolean(input.leap),
    year: Number(input.year) || 0,
    month: Number(input.month) || 0,
    day: Number(input.day) || 0,
    timeIndex:
      typeof input.timeIndex === "number" && input.timeIndex >= 0 && input.timeIndex <= 11
        ? input.timeIndex
        : -1,
  };

  return (
    <Link href={href} className={className} prefetch={false} onClick={() => saveSajuDraft(form)}>
      {children}
    </Link>
  );
}
