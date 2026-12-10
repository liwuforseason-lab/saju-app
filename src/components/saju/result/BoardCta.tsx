"use client";

import Link from "next/link";
import { birthFromResult } from "@/lib/form";
import { saveBoardBirth } from "@/lib/browser-session";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

/** 결과 화면에서 바로 궁합 보드로 이어지는 카드 (바이럴 동선) */
export default function BoardCta({ result }: Props) {
  // 주소에 생년월일을 넣지 않고, 이 탭의 브라우저 상태로만 넘깁니다.
  const birth = birthFromResult(result);

  return (
    <article className="card board-cta reveal">
      <div className="card__head">
        <h3>
          궁합 줄세우기 <span className="card__small">宮合 Ranking</span>
        </h3>
        <span className="card__sub">카톡 초대</span>
      </div>
      <p className="body">
        이 사주를 가운데 두고 친구·연인·최애의 궁합을 점수 순으로 줄 세워 보세요.
        보드를 저장하면 <strong>카톡 초대 링크</strong>가 생기고, 링크를 받은
        친구는 로그인 없이 자기 이름과 생년월일만 넣어 바로 순위에 참여해요.
      </p>
      <Link
        className="btn btn--primary btn--full"
        href="/board"
        onClick={() => saveBoardBirth(birth)}
      >
        내 궁합 보드 만들고 초대하기 <span className="btn__arrow">→</span>
      </Link>
      <p className="hint">
        보드 화면 위쪽의 <b>카톡으로 궁합 초대</b> 버튼을 누르면 친구에게 바로
        보낼 수 있어요.
      </p>
    </article>
  );
}
