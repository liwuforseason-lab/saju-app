import Link from "next/link";
import type { SajuResult } from "@/lib/saju/types";

interface Props {
  result: SajuResult;
}

/**
 * 계산 기준과 출생시간의 영향.
 * - 지시서 1-2: 채택 기준을 결과 화면에서 확인할 수 있게 하고,
 *   시간을 넣었을 때/모를 때 무엇이 달라지는지 밝힙니다.
 */
export default function BasisCard({ result }: Props) {
  const timeLabel = result.hasTime ? "출생시간 포함(8글자)" : "출생시간 모름(6글자)";

  return (
    <article className="card reveal" id="calc-basis">
      <div className="card__head">
        <h3>
          계산 기준 <span className="card__small">基準</span>
        </h3>
        <span className="card__sub">{timeLabel}</span>
      </div>

      <ul className="basis-list">
        <li>
          <b>년주·월주</b> — 절기 기준. 한 해의 시작은 1월 1일이 아니라 <b>입춘</b>이고,
          달의 경계도 절입일이에요.
        </li>
        <li>
          <b>일주</b> — <b>자정 00:00</b>에 바뀌는 기준. 자시(23:00~01:00)는 자정
          기준으로 계산해 23시대 출생도 그날의 일주를 씁니다.
        </li>
        <li>
          <b>시주</b> — 2시간 단위 시진의 가운데 시각으로 계산해요. (오시 11~13시 → 12시)
          태어난 날이 절입일이면 시각에 따라 년주·월주가 갈릴 수 있어요.
        </li>
        <li>
          <b>음력·윤달</b> — 한국천문연구원(KARI) 기준 한국 음력으로 양력으로 바꾼 뒤
          계산해요.
        </li>
      </ul>

      <div className="basis-note">
        <p>
          <b>출생시간을 넣으면 달라지는 것</b>: 시주 두 글자, 오행 개수와 비율, 십신 분포,
          신강·신약 정도, 재물·연애·직업운 점수, 오늘의 운세 점수까지 함께 달라져요.
          같은 날 태어나도 새벽과 저녁의 결과가 다른 이유예요.
        </p>
        <p>
          <b>시간을 모를 때</b>: 시주를 뺀 6글자로 계산합니다. 일간(나)과 성격, 오행의 큰
          흐름, 재물·일·관계의 결, 올해 흐름과 띠는 그대로 읽을 수 있어요. 다만 시주가
          담당하는 <b>말년의 흐름·자녀·숨은 재능</b>은 단정하지 않고, 점수도 6글자 기준임을
          기억해 주세요.
        </p>
      </div>

      <p className="hint">
        더 자세한 설명은 <Link href="/guide#how">사주 안내 · 계산 기준</Link>에서 볼 수
        있어요.
      </p>
    </article>
  );
}
