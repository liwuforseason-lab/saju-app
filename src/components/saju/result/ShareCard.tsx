"use client";

import ShareActions from "@/components/share/ShareActions";
import { useToast } from "@/components/ui/Toast";
import { copyToClipboard } from "@/lib/share";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
}

export default function ShareCard({ engine, result }: Props) {
  const { show } = useToast();
  const summary = engine.summaryText(result);
  // 화면에 보이는 글은 이름을 그대로 두지만, 밖으로 나가는 기본 공유 문구에는 이름을 넣지 않습니다.
  const name = result.input.name;
  const publicSummary = name ? summary.split(`${name} 님의 `).join("나의 ") : summary;

  const shareUrl = () => `${window.location.origin}/saju`;

  return (
    <article className="card card--share reveal" id="share-card">
      <div className="card__head">
        <h3>친구에게 보여주기</h3>
        <span className="card__sub">카톡·블로그·SNS</span>
      </div>
      <p className="body" style={{ whiteSpace: "pre-line" }}>
        {summary}
      </p>

      <ShareActions
        title="달서당 — 만세력 사주 풀이"
        description="여덟 글자로 보는 내 사주와 오늘의 기운. 무료로 확인해 보세요."
        getUrl={shareUrl}
        kakaoLabel="카톡으로 사주 공유"
        copyLabel="서비스 링크 복사"
        buttonTitle="내 사주도 보기"
        onNote={(message) => show(message)}
      />

      <button
        className="btn btn--soft btn--sm"
        type="button"
        style={{ marginTop: 8 }}
        onClick={async () => {
          const ok = await copyToClipboard(publicSummary);
          show(
            ok
              ? "결과를 복사했어요. 블로그·SNS에 붙여 넣어 보세요!"
              : "복사에 실패했어요. 길게 눌러 선택해 주세요.",
          );
        }}
      >
        결과 글 복사
      </button>

      <p className="hint">
        카톡으로 보내면 달서당 카드가 뜨고, 링크를 연 사람은 자기 생년월일로 따로 볼 수
        있어요. 공유 문구와 링크에는 이름·생년월일·태어난 시간이 담기지 않아요.
      </p>
    </article>
  );
}
