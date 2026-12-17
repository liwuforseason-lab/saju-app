/* 달서당 서비스 워커 — PWA 설치·오프라인 fallback·알림 표시만 담당합니다.
 *
 * 안전 규칙
 *  - `/api/`, `/auth/` 응답과 로그인·개인 결과 HTML 은 절대 캐시하지 않습니다.
 *  - 화면(HTML)은 항상 네트워크에서 받고, 오프라인일 때만 준비된 offline.html 을 보여 줍니다.
 *    (사용자별로 달라지는 화면을 캐시해 두면 다른 상태가 보일 수 있기 때문입니다.)
 *  - 정적 파일(_next/static, 이미지, 아이콘)만 캐시합니다.
 */

const VERSION = "dalseodang-v3-2026-12-18";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline.html";
const OFFLINE_CACHE = `${VERSION}-offline`;

const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(OFFLINE_CACHE);
      await cache.addAll(PRECACHE).catch(() => null);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(?:css|js|png|jpg|jpeg|webp|svg|gif|ico|woff2?|ttf|otf)$/i.test(url.pathname)
  );
}

function isNeverCached(url) {
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname === "/sw.js"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // 다른 사이트(광고·폰트 CDN)는 서비스 워커가 관여하지 않습니다.
  if (url.origin !== self.location.origin) return;
  if (isNeverCached(url)) return;

  // 화면 이동: 네트워크 우선, 실패하면 오프라인 안내
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cache = await caches.open(OFFLINE_CACHE);
          const offline = await cache.match(OFFLINE_URL);
          return (
            offline ||
            new Response("<h1>오프라인</h1><p>인터넷에 연결되면 다시 열어 주세요.</p>", {
              status: 200,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            })
          );
        }
      })(),
    );
    return;
  }

  if (!isStaticAsset(url)) return;

  // 정적 파일: 캐시에 있으면 바로 주고, 뒤에서 조용히 새로 받아 둡니다.
  event.respondWith(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(request);
      if (cached) {
        fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone()).catch(() => null);
          })
          .catch(() => null);
        return cached;
      }
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone()).catch(() => null);
        return response;
      } catch {
        return cached || Response.error();
      }
    })(),
  );
});

/* -------------------------------------------------------------- 알림 */

self.addEventListener("notificationclick", (event) => {
  const data = event.notification?.data || {};
  const target = typeof data.url === "string" ? data.url : "/today";
  event.notification?.close();
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of all) {
        if (client.url.includes(self.location.origin)) {
          await client.focus();
          if ("navigate" in client) await client.navigate(target).catch(() => null);
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(target);
    })(),
  );
});
