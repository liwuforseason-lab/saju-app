"use client";

import ShareMenu from "@/components/share/ShareMenu";
import { useToast } from "@/components/ui/Toast";
import type { SajuEngine, SajuResult } from "@/lib/saju/types";
import type { ShareImageData } from "@/lib/share-image";

interface Props {
  engine: SajuEngine;
  result: SajuResult;
  image: ShareImageData;
}

/**
 * 결과 공유 — 버튼은 하나(공유하기)로 모으고, 메뉴에서
 * [카카오톡 공유 / 링크 복사 / 결과 이미지 저장 / 결과 글 복사]를 고릅니다.
 */
export default function ShareCard({ engine, result, image }: Props) {
  const { show } = useToast();
  const summary = engine.summaryText(result);
  // 화면에 보이는 글은 이름을 그대로 두지만, 밖으로 나가는 공유 문구에는 이름을 넣지 않습니다.
  const name = result.input.name;
  const publicSummary = name ? summary.split(`${name} 님의 `).join("나의 ") : summary;

  return (
    <article className="card card--share reveal" id="share">
      <div className="card__head">
        <h3>친구에게 보여주기</h3>
        <span className="card__sub">카톡·블로그·SNS</span>
      </div>

      <p className="share-preview__label">공유할 글 미리보기</p>
      <p className="share-preview" id="shareSummary">
        {publicSummary}
      </p>

      <ShareMenu
        title="달서당 — 만세력 사주 풀이"
        description="여덟 글자로 보는 내 사주와 오늘의 기운. 무료로 확인해 보세요."
        getUrl={() => `${window.location.origin}/saju`}
        buttonTitle="내 사주도 보기"
        summaryText={publicSummary}
        image={image}
        label="공유하기"
        variant="primary"
        size="md"
        onNote={(message) => show(message)}
        className="share-menu--full"
      />

      <p className="hint">
        카톡으로 보내면 달서당 카드가 뜨고, 링크를 연 사람은 자기 생년월일로 따로 볼 수
        있어요. 공유 문구·이미지·링크에는 이름·생년월일·태어난 시간이 담기지 않아요.
      </p>
    </article>
  );
}
