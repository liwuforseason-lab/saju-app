interface Props {
  className?: string;
  /** 화면 낭독기에서 읽을 이름 */
  title?: string;
}

/** 달서당 마크 — 초승달과 작은 별 */
export default function BrandMark({ className, title }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="dalbit-mark" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F0DCA8" />
          <stop offset="1" stopColor="#C4A05C" />
        </linearGradient>
      </defs>
      <path
        d="M31.5 5.5a17.5 17.5 0 1 0 11 28.4A19.5 19.5 0 0 1 31.5 5.5Z"
        fill="url(#dalbit-mark)"
      />
      <path
        d="M36 14.5l1.5 4.2 4.2 1.5-4.2 1.5L36 26l-1.5-4.3-4.2-1.5 4.2-1.5L36 14.5Z"
        fill="url(#dalbit-mark)"
        opacity=".95"
      />
    </svg>
  );
}
