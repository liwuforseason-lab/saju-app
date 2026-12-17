/**
 * 결과 이미지(공유 카드) 만들기 — 브라우저 Canvas 만 씁니다. (외부 API·서버 비용 0)
 *
 * 담는 것: 달서당 브랜드 · 옥토끼/달빛 테마 · 사이트 주소 · 일주 · 오행 요약 · 오늘 요약
 * 담지 않는 것: 이름 · 생년월일 · 태어난 시간 (공유 이미지에 개인정보가 남지 않도록
 *               이 함수는 애초에 그 값을 받지 않습니다)
 */

export interface ShareImageData {
  /** 일주 간지 (예: "임자") */
  dayGanja: string;
  /** 일주 한자 (예: "壬子") */
  dayHanja: string;
  /** 가장 강한 오행 (예: "목") */
  strongest: string;
  /** 가장 약한 오행 (예: "금") */
  weakest: string;
  /** 오늘 점수(없으면 null) */
  todayScore: number | null;
  /** 오늘 점수 평가 (예: "매우 좋음") */
  todayLabel: string;
  /** 오늘 일진 (예: "병인") */
  todayGanja: string;
}

const SITE = "saju-app-two-psi.vercel.app";
const HANJA: Record<string, string> = { 목: "木", 화: "火", 토: "土", 금: "金", 수: "水" };
/** 밝은 카드 위에서도 읽히도록 어둡게 잡은 오행 색 */
const COLOR: Record<string, string> = {
  목: "#2F7D52",
  화: "#C2513C",
  토: "#8C6A21",
  금: "#5A6274",
  수: "#2F5A96",
};

export const SHARE_IMAGE_WIDTH = 1080;
export const SHARE_IMAGE_HEIGHT = 1350;

const SERIF = '"Noto Serif CJK KR", "Nanum Myeongjo", "Hahmlet", serif';
const SANS = '"Noto Sans CJK KR", "Pretendard", "Apple SD Gothic Neo", sans-serif';

/** 은은한 별 — 매번 같은 자리에 찍히도록 고정 좌표를 씁니다. */
const STARS: { x: number; y: number; r: number; a: number }[] = [
  { x: 140, y: 180, r: 3, a: 0.8 },
  { x: 250, y: 120, r: 2, a: 0.5 },
  { x: 380, y: 210, r: 2.5, a: 0.7 },
  { x: 720, y: 150, r: 2, a: 0.55 },
  { x: 850, y: 240, r: 3, a: 0.75 },
  { x: 930, y: 120, r: 2, a: 0.4 },
  { x: 105, y: 420, r: 2, a: 0.45 },
  { x: 960, y: 430, r: 2.4, a: 0.6 },
  { x: 200, y: 560, r: 2, a: 0.35 },
  { x: 880, y: 560, r: 2, a: 0.45 },
  { x: 320, y: 90, r: 2, a: 0.6 },
  { x: 600, y: 95, r: 2.5, a: 0.5 },
];

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, height / 2, width / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function centered(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  font: string,
  color: string,
  letterSpacing = 0,
): void {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if ("letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${letterSpacing}px`;
  }
  ctx.fillText(text, SHARE_IMAGE_WIDTH / 2, y);
  ctx.restore();
}

/**
 * 달서당 공유 이미지를 그립니다. (1080×1350 PNG)
 * 브라우저에서만 호출하세요.
 */
export function renderShareImage(data: ShareImageData): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_IMAGE_WIDTH;
  canvas.height = SHARE_IMAGE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const W = SHARE_IMAGE_WIDTH;

  // 배경 — 밤하늘
  const sky = ctx.createLinearGradient(0, 0, 0, SHARE_IMAGE_HEIGHT);
  sky.addColorStop(0, "#0F1528");
  sky.addColorStop(0.45, "#1A2340");
  sky.addColorStop(1, "#26243A");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SHARE_IMAGE_HEIGHT);

  // 아래쪽 한지 결
  const paper = ctx.createLinearGradient(0, 940, 0, SHARE_IMAGE_HEIGHT);
  paper.addColorStop(0, "rgba(248, 242, 231, 0)");
  paper.addColorStop(1, "rgba(248, 242, 231, 0.10)");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 900, W, SHARE_IMAGE_HEIGHT - 900);

  // 별
  STARS.forEach((star) => {
    ctx.beginPath();
    ctx.fillStyle = `rgba(233, 214, 172, ${star.a})`;
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 달 — 부드러운 빛무리 + 원
  const moonX = W / 2;
  const moonY = 320;
  const halo = ctx.createRadialGradient(moonX, moonY, 40, moonX, moonY, 320);
  halo.addColorStop(0, "rgba(251, 241, 216, 0.34)");
  halo.addColorStop(0.55, "rgba(251, 241, 216, 0.10)");
  halo.addColorStop(1, "rgba(251, 241, 216, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 320, 0, Math.PI * 2);
  ctx.fill();

  const moon = ctx.createRadialGradient(moonX - 40, moonY - 50, 20, moonX, moonY, 150);
  moon.addColorStop(0, "#FFF9EA");
  moon.addColorStop(0.75, "#F3E4C2");
  moon.addColorStop(1, "#E6D2A8");
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
  ctx.fill();

  // 옥토끼 실루엣 (달 안쪽)
  ctx.save();
  ctx.fillStyle = "rgba(185, 160, 112, 0.30)";
  ctx.beginPath();
  ctx.ellipse(moonX + 6, moonY + 44, 34, 30, 0, 0, Math.PI * 2); // 몸
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(moonX - 14, moonY + 6, 20, 18, 0, 0, Math.PI * 2); // 머리
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(moonX - 26, moonY - 24, 7, 20, -0.32, 0, Math.PI * 2); // 귀
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(moonX - 8, moonY - 24, 7, 20, 0.24, 0, Math.PI * 2); // 귀
  ctx.fill();
  ctx.restore();

  // 브랜드
  centered(ctx, "달서당", 610, `600 58px ${SERIF}`, "#F7EBD2", 10);
  centered(ctx, "DALSEODANG · 만세력 사주", 660, `400 24px ${SANS}`, "rgba(233, 214, 172, 0.75)", 4);

  // 가운데 카드
  const cardX = 90;
  const cardY = 720;
  const cardW = W - 180;
  const cardH = 500;
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, 40);
  const card = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  card.addColorStop(0, "rgba(255, 253, 248, 0.96)");
  card.addColorStop(1, "rgba(246, 238, 224, 0.94)");
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = "rgba(198, 161, 91, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  centered(
    ctx,
    "나를 대표하는 하루의 기운",
    cardY + 74,
    `400 26px ${SANS}`,
    "#8A8272",
    2,
  );
  centered(
    ctx,
    `일주 ${data.dayGanja}(${data.dayHanja})`,
    cardY + 168,
    `600 74px ${SERIF}`,
    "#151B2E",
  );

  // 오행 요약 두 칸
  const chipY = cardY + 216;
  const chipH = 92;
  const gap = 24;
  const chipW = (cardW - 80 - gap) / 2;
  const chips = [
    { label: "가장 강한 기운", elem: data.strongest },
    { label: "가장 약한 기운", elem: data.weakest },
  ];
  chips.forEach((chip, index) => {
    const x = cardX + 40 + index * (chipW + gap);
    ctx.save();
    roundRect(ctx, x, chipY, chipW, chipH, 22);
    ctx.fillStyle = "rgba(21, 27, 46, 0.045)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `400 22px ${SANS}`;
    ctx.fillStyle = "#8A8272";
    ctx.fillText(chip.label, x + 24, chipY + 30);
    ctx.font = `600 38px ${SERIF}`;
    ctx.fillStyle = COLOR[chip.elem] ?? "#151B2E";
    ctx.fillText(`${chip.elem} ${HANJA[chip.elem] ?? ""}`, x + 24, chipY + 64);
    ctx.restore();
  });

  // 오늘 요약
  const todayY = chipY + chipH + 50;
  if (data.todayScore !== null) {
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = `400 24px ${SANS}`;
    ctx.fillStyle = "#8A8272";
    ctx.fillText(`오늘의 운세${data.todayGanja ? ` · 일진 ${data.todayGanja}` : ""}`, cardX + 42, todayY);
    ctx.font = `600 56px ${SERIF}`;
    ctx.fillStyle = "#151B2E";
    const scoreText = String(data.todayScore);
    ctx.fillText(scoreText, cardX + 42, todayY + 62);
    const scoreW = ctx.measureText(scoreText).width;
    ctx.font = `500 26px ${SANS}`;
    ctx.fillStyle = "#B78B33";
    ctx.fillText("점", cardX + 42 + scoreW + 6, todayY + 60);
    ctx.font = `500 30px ${SANS}`;
    ctx.fillStyle = "#5E667C";
    ctx.fillText(data.todayLabel, cardX + 42 + scoreW + 42, todayY + 60);
    ctx.restore();

    // 점수 막대
    const barX = cardX + 42;
    const barY = todayY + 80;
    const barW = cardW - 84;
    ctx.save();
    roundRect(ctx, barX, barY, barW, 14, 7);
    ctx.fillStyle = "rgba(21, 27, 46, 0.10)";
    ctx.fill();
    roundRect(ctx, barX, barY, Math.max(14, (barW * Math.min(100, data.todayScore)) / 100), 14, 7);
    const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    barGrad.addColorStop(0, "#C6A15B");
    barGrad.addColorStop(1, "#E9D6AC");
    ctx.fillStyle = barGrad;
    ctx.fill();
    ctx.restore();
  } else {
    centered(ctx, "오늘의 운세는 달서당에서 확인해 보세요", todayY + 40, `500 28px ${SANS}`, "#5E667C");
  }

  // 하단
  centered(ctx, SITE, 1262, `500 30px ${SANS}`, "rgba(247, 235, 210, 0.92)", 1.5);
  centered(
    ctx,
    "무료 만세력 사주 · 오늘의 운세 · 띠별 운세",
    1306,
    `400 22px ${SANS}`,
    "rgba(233, 214, 172, 0.62)",
    1,
  );

  return canvas;
}

/** 이미지를 PNG 로 저장합니다. (모바일·데스크톱 공통 다운로드) */
export async function saveShareImage(data: ShareImageData): Promise<boolean> {
  if (typeof document === "undefined") return false;
  try {
    const canvas = renderShareImage(data);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((value) => resolve(value), "image/png");
    });
    if (!blob) return false;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dalseodang-saju.png";
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  } catch {
    return false;
  }
}
