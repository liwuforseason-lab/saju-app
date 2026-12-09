# 달서당 — 무료 사주 · 띠별 운세

밤하늘·한지 결의 오리지널 동양풍 사이트. 만세력으로 사주팔자를 계산해 **무료로** 풀어 주고,
수익은 **구글 애드센스 + 쿠팡 파트너스**로 만듭니다. (결제·코인·회원가입 필수 아님)

- 배포: https://saju-app-two-psi.vercel.app
- 프런트: Next.js 15 (App Router) · React 19 · TypeScript
- 저장(선택): Supabase Auth(카카오) + Postgres, 없어도 모든 풀이 동작
- 계산 엔진: `src/lib/saju/` (절기·윤달 반영 만세력, 1900~2035)

## 화면

| 경로 | 내용 |
| --- | --- |
| `/` | 밤하늘 풀스크린 첫 화면 + 오늘의 띠별 운세 + 무료 메뉴 + 개운템 |
| `/saju` | 만세력 사주 풀이 (사주팔자·오행·일간·운세·개운템·궁합·공유) |
| `/zodiac`, `/zodiac/[띠]` | 12띠 오늘의 운세·재물/애정/일/건강운·행운 |
| `/today` | 생년월일로 보는 오늘의 운세 |
| `/report/[type]` | 신년운세·연애운·궁합·대운·월별운세 (전부 무료) |
| `/board` | 궁합 줄세우기 보드 |
| `/guide` | 사주·만세력·오행 안내 (애드센스 심사용 콘텐츠) |
| `/terms`, `/privacy` | 이용약관·개인정보처리방침 (광고·제휴 고지 포함) |
| `/ads.txt` | 애드센스 게시자 ID가 있으면 자동 생성 |

## 수익화 설정

`.env.example` 참고.

- `NEXT_PUBLIC_ADSENSE_CLIENT` (`ca-pub-…`) — 넣는 즉시 광고 스크립트·ads.txt·슬롯이 켜집니다.
  광고 단위를 만들었다면 `NEXT_PUBLIC_ADSENSE_SLOT_TOP/MIDDLE/BOTTOM` 도 함께 넣으세요.
- `NEXT_PUBLIC_COUPANG_PARTNER_ID` — 기본값 `AF6829761`. 개운템 링크에 자동으로 붙습니다.

## 개발

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

## 이미지

`public/assets/dalbit/` 의 일러스트(첫 화면 밤하늘·옥토끼 도사·밤 풍경)는 이 사이트를 위해
새로 생성한 오리지널 이미지입니다. 다른 사이트의 캐릭터·이미지를 쓰지 않습니다.
