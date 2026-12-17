import type { Metadata, Viewport } from "next";
import LocalRetentionGuard from "@/components/site/LocalRetentionGuard";
import NotifyScheduler from "@/components/notify/NotifyScheduler";
import ServiceWorkerRegister from "@/components/pwa/ServiceWorkerRegister";
import "./globals.css";
import "./dalbit.css";
import "./v3.css";
import { BRAND } from "@/lib/brand";
import { ADSENSE_CLIENT, GSC_VERIFICATION, SITE_URL } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BRAND.name} — 무료 사주·띠별 운세·오늘의 운세`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  keywords: [
    "사주",
    "사주팔자",
    "만세력",
    "무료 사주",
    "띠별 운세",
    "오늘의 운세",
    "오행",
    "궁합",
    "신년운세",
    "달서당",
  ],
  applicationName: BRAND.name,
  openGraph: {
    title: `${BRAND.name} — ${BRAND.oneLine}`,
    description: BRAND.description,
    type: "website",
    locale: "ko_KR",
    siteName: BRAND.name,
    images: [
      {
        url: "/assets/dalbit/og.jpg",
        width: 1200,
        height: 630,
        alt: "달빛 아래 초승달에 앉은 옥토끼와 밤하늘",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.oneLine}`,
    description: BRAND.description,
    images: ["/assets/dalbit/og.jpg"],
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: BRAND.name,
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  ...(GSC_VERIFICATION
    ? { verification: { google: GSC_VERIFICATION } }
    : {}),
  ...(ADSENSE_CLIENT
    ? { other: { "google-adsense-account": ADSENSE_CLIENT } }
    : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B1226",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@400;500;600;700&family=Gowun+Dodum&family=Nanum+Brush+Script&display=swap"
          rel="stylesheet"
        />
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230B1226'/%3E%3Cpath d='M42 12a20 20 0 1 0 12 32A22 22 0 0 1 42 12Z' fill='%23E3C98A'/%3E%3C/svg%3E"
        />
        {/* 애드센스 게시자 ID가 있으면 모든 페이지 <head>에 소유 확인 스크립트를 넣습니다. */}
        {ADSENSE_CLIENT ? (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
          />
        ) : null}
      </head>
      <body>
        <LocalRetentionGuard />
        <ServiceWorkerRegister />
        <NotifyScheduler />
        {children}
      </body>
    </html>
  );
}
