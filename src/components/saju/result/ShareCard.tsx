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
  const oneLine = summary.split("\n")[0]?.slice(0, 90) ?? "내 사주팔자 풀이";

  const shareUrl = () =>
    `${window.location.origin}/saju?${engine.toShareParams(result)}`;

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
        title={`${result.input.name ? `${result.input.name} 님의` : "나의"} 사주 — 달서당`}
        description={oneLine}
        getUrl={shareUrl}
        kakaoLabel="카톡으로 사주 공유"
        copyLabel="링크 복사"
        buttonTitle="내 사주도 보기"
        onNote={(message) => show(message)}
      />

      <button
        className="btn btn--soft btn--sm"
        type="button"
        style={{ marginTop: 8 }}
        onClick={async () => {
          const ok = await copyToClipboard(summary);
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
        카톡으로 보내면 달서당 카드가 뜨고, 링크를 열면 같은 사주가 다시 계산돼요.
      </p>
    </article>
  );
}
