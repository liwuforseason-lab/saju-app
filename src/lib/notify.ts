/**
 * 오늘의 운세 알림 — 0원(외부 푸시 서버 없이) 동의 기반.
 *
 * 설정은 이 브라우저(localStorage, `dalseodang:` 접두사 → [저장 삭제] 때 함께 정리)에만
 * 저장합니다. 켜면 브라우저 알림 권한을 묻고, 정한 시간이 지났는데 아직 오늘 알림을
 * 보내지 않았으면 서비스 워커로 알림을 띄웁니다.
 *
 * 한계(보고서 ⑤에 그대로 적습니다)
 *  - VAPID 웹 푸시 서버가 없으므로, 달서당을 **열어 둔 동안** 또는 **그날 처음 열었을 때**
 *    시간이 지난 알림을 보냅니다. 사이트를 완전히 닫아 둔 채 정시에 울리지는 않습니다.
 *  - iOS 는 16.4+ 에서 '홈 화면에 추가'한 앱(PWA)에서만 알림을 허용합니다.
 */

export interface NotifySettings {
  /** 사용자가 직접 켠 경우에만 true (기본 OFF) */
  enabled: boolean;
  /** "HH:MM" (한국 시간) */
  time: string;
  /** 마지막으로 보낸 날 (YYYY-MM-DD, 한국 시간) */
  lastSent: string | null;
}

const NOTIFY_KEY = "dalseodang:notify";
export const NOTIFY_EVENT = "dalseodang:notify-changed";

export const DEFAULT_NOTIFY: NotifySettings = {
  enabled: false,
  time: "08:00",
  lastSent: null,
};

export const DEFAULT_NOTIFY_TIMES = ["07:00", "08:00", "09:00", "12:00", "18:00", "21:00"];

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

/** "HH:MM" 인지 확인하고 정규화 */
export function normalizeNotifyTime(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_NOTIFY.time;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return DEFAULT_NOTIFY.time;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return DEFAULT_NOTIFY.time;
  if (!Number.isFinite(minute) || minute < 0 || minute > 59) return DEFAULT_NOTIFY.time;
  return `${pad2(hour)}:${pad2(minute)}`;
}

export function loadNotifySettings(): NotifySettings {
  if (typeof window === "undefined") return { ...DEFAULT_NOTIFY };
  try {
    const raw = window.localStorage.getItem(NOTIFY_KEY);
    if (!raw) return { ...DEFAULT_NOTIFY };
    const parsed = JSON.parse(raw) as Partial<NotifySettings> | null;
    return {
      enabled: parsed?.enabled === true,
      time: normalizeNotifyTime(parsed?.time),
      lastSent: typeof parsed?.lastSent === "string" ? parsed.lastSent : null,
    };
  } catch {
    return { ...DEFAULT_NOTIFY };
  }
}

export function saveNotifySettings(patch: Partial<NotifySettings>): NotifySettings {
  const next: NotifySettings = { ...loadNotifySettings(), ...patch };
  next.time = normalizeNotifyTime(next.time);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(NOTIFY_KEY, JSON.stringify(next));
    } catch {
      /* 저장소를 쓸 수 없으면 이번 화면에서만 동작합니다. */
    }
    try {
      window.dispatchEvent(new CustomEvent(NOTIFY_EVENT, { detail: next }));
    } catch {
      /* 무시 */
    }
  }
  return next;
}

export function notifySupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/** 'default' | 'granted' | 'denied' | 'unsupported' */
export function notifyPermission(): NotificationPermission | "unsupported" {
  if (!notifySupported()) return "unsupported";
  return Notification.permission;
}

/** 브라우저 알림 권한을 묻습니다(버튼 클릭 같은 사용자 동작 안에서만 부릅니다). */
export async function requestNotifyPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!notifySupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/* ---------------------------------------------------------------- 한국 시간 기준 */

/** 지금이 한국 시간으로 몇 분인지 (0~1439) */
export function kstMinutes(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  // hour12:false 에서 자정이 '24'로 오는 브라우저 보정
  return ((hour % 24) * 60 + minute) % 1440;
}

/** 한국 시간 기준 오늘 날짜 키 (YYYY-MM-DD) */
export function kstDateKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function minutesOf(time: string): number {
  const [hour, minute] = normalizeNotifyTime(time).split(":");
  return Number(hour) * 60 + Number(minute);
}

/** 정한 시간이 오늘 아직이면 오늘, 지났으면 내일 (화면 안내용) */
export function nextNotifyLabel(time: string, now: Date = new Date()): string {
  const due = minutesOf(time);
  const left = due - kstMinutes(now);
  if (left <= 0) return "내일 " + normalizeNotifyTime(time);
  return `오늘 ${normalizeNotifyTime(time)}`;
}

/* ---------------------------------------------------------------- 알림 보내기 */

interface ShowOptions {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

async function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    const ready = await navigator.serviceWorker.getRegistration();
    const registration = ready ?? (await navigator.serviceWorker.ready);
    return registration ?? null;
  } catch {
    return null;
  }
}

/** 알림 한 건을 띄웁니다. 서비스 워커 → (없으면) 페이지 알림 순서로 시도합니다. */
export async function showDailyNotification({
  title,
  body,
  url = "/today",
  tag = "dalseodang-daily",
}: ShowOptions): Promise<boolean> {
  if (!notifySupported() || Notification.permission !== "granted") return false;

  const icon = "/icons/icon-192.png";
  const registration = await serviceWorkerRegistration();
  if (registration) {
    try {
      await registration.showNotification(title, {
        body,
        icon,
        badge: icon,
        tag,
        lang: "ko",
        data: { url },
      });
      return true;
    } catch {
      /* 아래 페이지 알림으로 이어서 시도합니다. */
    }
  }

  try {
    const notification = new Notification(title, { body, icon, tag, lang: "ko" });
    notification.onclick = () => {
      try {
        window.focus();
        window.location.href = url;
      } catch {
        /* 무시 */
      }
    };
    return true;
  } catch {
    return false;
  }
}
