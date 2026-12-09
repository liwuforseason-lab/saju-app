/**
 * 사이트 브랜드 한 곳 정의.
 * 화면·메타데이터·공유 문구가 모두 같은 이름을 쓰도록 모읍니다.
 */
export const BRAND = {
  /** 서비스 이름 */
  name: "달서당",
  /** 이름 아래에 붙는 짧은 소개 */
  tagline: "달빛 아래 펼치는 내 사주",
  /** 한 줄 설명 (메타·OG) */
  oneLine: "만세력으로 읽는 내 여덟 글자",
  /** 캐릭터 소개 */
  character: "옥토끼 도사",
  description:
    "태어난 순간의 여덟 글자(사주팔자)를 만세력으로 풀어 오행 균형, 타고난 성향, 2027년 흐름과 오늘의 운세, 띠별 운세까지 무료로 확인하세요. 가입 없이 30초면 충분해요.",
  /** 이용 문의 (실제 메일로 바꾸려면 NEXT_PUBLIC_CONTACT_EMAIL) */
  fallbackContact: "liwu.for.season@gmail.com",
} as const;

export const NAV = [
  { href: "/saju", label: "사주 풀이" },
  { href: "/zodiac", label: "띠별 운세" },
  { href: "/today", label: "오늘의 운세" },
  { href: "/board", label: "궁합" },
  { href: "/guide", label: "사주 안내" },
] as const;
