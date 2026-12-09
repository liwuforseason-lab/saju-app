import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** 내부 확인용: 모바일 화면을 390×844 프레임으로 미리 보기 (배포 후 제거) */
export default async function FramePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const { p } = await searchParams;
  const path = p && p.startsWith("/") ? p : "/";

  return (
    <main
      style={{
        minHeight: "100vh",
        margin: 0,
        padding: "20px",
        background: "#1b1b1f",
        display: "flex",
        gap: 20,
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <iframe
        src={path}
        title={path}
        style={{
          width: 390,
          height: 844,
          border: 0,
          borderRadius: 24,
          background: "#fff",
          boxShadow: "0 20px 60px rgba(0,0,0,.5)",
        }}
      />
    </main>
  );
}
