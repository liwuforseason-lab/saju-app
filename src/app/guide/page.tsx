import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import BottomTabs from "@/components/kid/BottomTabs";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "사주 안내 — 사주팔자·만세력·오행 쉽게 이해하기",
  description:
    "사주팔자와 만세력, 오행과 십성, 대운과 세운을 처음 보는 사람도 이해할 수 있게 정리했습니다. 달서당이 사주를 계산하는 방식과 운세를 읽는 태도도 함께 안내합니다.",
  alternates: { canonical: "/guide" },
};

const TOC = [
  { id: "what", label: "사주팔자란 무엇인가요" },
  { id: "manseryeok", label: "만세력과 절기" },
  { id: "ohaeng", label: "오행의 균형" },
  { id: "sipsin", label: "십성과 성향" },
  { id: "daewoon", label: "대운·세운·일진" },
  { id: "how", label: "달서당은 이렇게 계산해요" },
  { id: "faq", label: "자주 묻는 질문" },
];

export default function GuidePage() {
  return (
    <>
      <main className="app app--wide">
        <SiteHeader back title="사주 안내" />

        <section className="page-hero">
          <p className="page-hero__kicker">처음 보는 사람을 위한 안내</p>
          <h1>
            사주, <em>어렵지 않아요</em>
          </h1>
          <p>
            사주는 점을 치는 암호가 아니라, 태어난 순간의 계절과 기운을 여덟 글자로
            적어 둔 기록이에요. 읽는 법을 조금만 알면 내 성격과 습관, 사람을 대하는
            방식까지 스스로 이해할 수 있습니다.
          </p>
        </section>

        <nav className="toc" aria-label="목차">
          {TOC.map((item, index) => (
            <a key={item.id} href={`#${item.id}`}>
              <span>{index + 1}</span>
              {item.label}
            </a>
          ))}
        </nav>

        <article className="prose-card" id="what">
          <h2>1. 사주팔자(四柱八字)란 무엇인가요</h2>
          <p>
            사주(四柱)는 태어난 해·달·일·시의 네 기둥을 말하고, 팔자(八字)는 그 기둥마다
            위아래로 붙는 두 글자, 모두 여덟 글자를 말해요. 예를 들어 1999년 4월 22일
            낮에 태어났다면 해·달·일·시 각각에 하늘의 기운(천간)과 땅의 기운(지지)이
            하나씩 붙어 여덟 글자가 완성됩니다.
          </p>
          <p>
            이 글자들은 그냥 이름표가 아니에요. 각 글자에는 나무(목)·불(화)·흙(토)·
            쇠(금)·물(수)의 성질이 하나씩 배정되어 있고, 그 성질이 서로 돕거나 부딪히는
            관계를 읽는 것이 사주 풀이의 출발점입니다. 여덟 글자 중에서 나를 대표하는
            글자는 태어난 날의 천간, 즉 <b>일간</b>이에요. 그래서 사주를 볼 때 가장 먼저
            보는 것이 일간입니다.
          </p>

          <h3>같은 날 태어나도 사주가 다른 이유</h3>
          <p>
            태어난 시(時)까지 알면 네 기둥이 모두 채워지고, 시를 모르면 세 기둥만으로
            봅니다. 시는 하루의 기운이 바뀌는 지점이라, 같은 날 태어나도 새벽과 저녁의
            사주가 다르게 읽히는 이유가 여기에 있어요. 달서당은 시를 모르는 경우에도
            나머지 세 기둥으로 충분히 읽을 수 있게 풀이를 구성합니다.
          </p>
        </article>

        <AdSlot variant="top" />

        <article className="prose-card" id="manseryeok">
          <h2>2. 만세력과 절기 — 사주 계산의 기준</h2>
          <p>
            만세력(萬歲曆)은 몇 년, 몇 월, 몇 일이 어떤 간지에 해당하는지 미리 계산해
            둔 달력이에요. 사주를 볼 때는 양력 생일을 그대로 쓰지 않고, 그날의 절기와
            간지를 확인해서 여덟 글자를 뽑습니다.
          </p>
          <p>
            특히 중요한 것이 <b>절기(節氣)</b>예요. 사주에서 한 해의 시작은 1월 1일이
            아니라 입춘(立春)이고, 한 달의 경계도 1일이 아니라 절입일입니다. 그래서
            2월 초에 태어난 사람은 입춘 전후로 해의 기둥이 바뀌기도 해요. 음력 생일로
            태어난 사람은 윤달까지 확인해서 양력으로 정확히 변환해야 합니다.
          </p>
          <p>
            달서당은 한국천문연구원 기준 음양력 변환과 절기 정보를 사용하는 만세력
            엔진으로 계산합니다. 미리 만들어 둔 표를 그대로 보여 주는 방식이 아니라,
            입력한 생년월일시로 그 자리에서 여덟 글자를 계산하는 방식이에요.
          </p>
        </article>

        <article className="prose-card" id="ohaeng">
          <h2>3. 오행의 균형 — 부족한 기운을 채우는 법</h2>
          <p>
            오행은 목(木)·화(火)·토(土)·금(金)·수(水) 다섯 가지 기운이에요. 나무는
            자라남, 불은 열정과 표현, 흙은 안정과 중심, 쇠는 결단과 정리, 물은 지혜와
            흐름을 상징합니다.
          </p>
          <p>
            사주를 보면 이 다섯 기운이 몇 개씩 있는지 셀 수 있어요. 특정 기운이 유난히
            많으면 그 성질이 강하게 나타나고, 아예 없거나 약하면 그 부분이 삶에서
            자주 아쉬움으로 나타납니다. 예를 들어 물의 기운이 거의 없다면 쉬지 않고
            밀어붙이기보다, 흐름을 만들고 비우는 연습이 필요하다는 식으로 읽어요.
          </p>
          <p>
            달서당이 알려 주는 <b>개운템</b>도 여기에서 출발합니다. 부족한 오행의 색과
            소재를 일상에 더하는 것이 가장 현실적인 방법이라, 사주 결과 화면에서
            필요한 기운과 어울리는 물건을 함께 보여 드려요. 다만 물건보다 중요한 것은
            습관입니다. 같은 기운을 만드는 생활 습관을 함께 제안합니다.
          </p>
        </article>

        <article className="prose-card" id="sipsin">
          <h2>4. 십성(十星)과 성향 — 관계를 읽는 열 개의 이름</h2>
          <p>
            십성은 여덟 글자가 나를 기준으로 어떤 관계를 맺는지 열 가지로 나눈 이름이에요.
            비견·겁재는 나와 같은 기운(자아·동료), 식신·상관은 내가 내보내는 기운
            (표현·재능), 편재·정재는 내가 다루는 재물, 편관·정관은 나를 누르는 책임과
            조직, 편인·정인은 나를 채워 주는 배움과 보호입니다.
          </p>
          <p>
            이 비율을 보면 “왜 나는 이 일에서 힘을 쓰고, 왜 저 사람과 부딪히는지”가
            조금 더 선명해져요. 예를 들어 재성이 강한 사람은 기회를 잡는 감각이 좋지만
            모으는 힘이 약할 수 있고, 인성이 강한 사람은 배움이 깊지만 실행이 늦어지기
            쉽습니다. 좋고 나쁨이 아니라 쓰는 방식의 문제예요.
          </p>
        </article>

        <AdSlot variant="middle" />

        <article className="prose-card" id="daewoon">
          <h2>5. 대운·세운·일진 — 시간의 흐름으로 보기</h2>
          <p>
            사주가 타고난 그릇이라면, 대운·세운·일진은 그 그릇에 들어오는 때의 기운이에요.
            대운은 10년 단위로 바뀌는 큰 흐름, 세운은 해마다 바뀌는 흐름, 일진은 하루하루의
            기운입니다.
          </p>
          <p>
            그래서 같은 사주라도 어떤 해에는 일이 잘 풀리고 어떤 해에는 몸을 낮춰야
            합니다. 중요한 결정을 앞두고 있다면 대운과 세운을 함께 보고, 오늘 하루의
            컨디션은 일진으로 확인하는 식으로 쓰면 좋아요. 달서당은 이 세 가지를 각각
            다른 화면에서 보여 드립니다.
          </p>
          <h3>운세를 읽는 태도</h3>
          <p>
            운세는 정답지가 아니라 참고서예요. 좋은 날이라고 아무것도 하지 않으면 좋은
            일이 생기지 않고, 조심하라고 한 날도 준비하면 충분히 넘길 수 있습니다.
            달서당의 풀이는 “그래서 오늘 무엇을 해 볼까”까지 남기는 것을 목표로 합니다.
          </p>
        </article>

        <article className="prose-card" id="how">
          <h2>6. {BRAND.name}은 이렇게 계산해요</h2>
          <ul className="prose-list">
            <li>절기와 윤달을 반영한 만세력으로 해·달·일·시의 여덟 글자를 계산합니다.</li>
            <li>음력 생일은 한국 음력 기준으로 양력 변환한 뒤 계산합니다.</li>
            <li>같은 생년월일시에는 언제나 같은 결과가 나오도록 계산합니다.</li>
            <li>
              입력한 생년월일은 풀이를 만드는 데만 쓰고, 저장을 누르지 않으면 서버에
              남기지 않습니다.
            </li>
            <li>
              모든 풀이는 무료이며, 로그인 없이 볼 수 있습니다. 사이트 운영은 광고와
              제휴 링크 수익으로 이어집니다.
            </li>
          </ul>
        </article>

        <article className="prose-card" id="faq">
          <h2>7. 자주 묻는 질문</h2>
          <details className="faq2">
            <summary>태어난 시간을 모르면 어떻게 하나요?</summary>
            <p>
              시간을 비워 두고 봐도 괜찮아요. 세 기둥으로 성격·오행·재물·관계의 큰
              흐름을 읽고, 시에 해당하는 부분만 “모름”으로 표시합니다.
            </p>
          </details>
          <details className="faq2">
            <summary>음력 생일인데 그대로 넣어도 되나요?</summary>
            <p>
              생년월일 입력 칸에서 음력을 선택하고, 윤달이면 윤달 표시를 해 주세요.
              양력으로 정확히 변환해 계산합니다.
            </p>
          </details>
          <details className="faq2">
            <summary>운세가 나쁘게 나오면 어떻게 해야 하나요?</summary>
            <p>
              나쁜 운은 “피하라”는 뜻보다 “준비하라”는 신호에 가까워요. 무리한 결정을
              미루고, 몸을 아끼고, 말을 한 번 더 곱씹는 것만으로 충분합니다.
            </p>
          </details>
          <details className="faq2">
            <summary>사주는 정말 맞나요?</summary>
            <p>
              사주는 오랜 시간 쌓인 상징 체계이지 과학적 예측이 아니에요. 나를 돌아보는
              언어로 쓰면 유용하지만, 의료·법률·투자 같은 중요한 판단을 대신해서는
              안 됩니다.
            </p>
          </details>
        </article>

        <section className="cta-band">
          <p>여기까지 읽었다면</p>
          <h2>이제 내 여덟 글자를 직접 볼 차례예요</h2>
          <Link className="btn btn--primary btn--full" href="/saju" prefetch={false}>
            내 사주팔자 바로 확인하기
            <span className="btn__arrow">→</span>
          </Link>
        </section>

        <AdSlot variant="bottom" />

        <SiteFooter />
      </main>
      <BottomTabs />
    </>
  );
}
