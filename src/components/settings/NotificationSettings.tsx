"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSajuProfiles } from "@/components/auth/useSajuProfiles";
import {
  DEFAULT_NOTIFY_TIMES,
  kstDateKey,
  kstMinutes,
  loadNotifySettings,
  minutesOf,
  nextNotifyLabel,
  notifyPermission,
  notifySupported,
  normalizeNotifyTime,
  requestNotifyPermission,
  saveNotifySettings,
  showDailyNotification,
  type NotifySettings,
} from "@/lib/notify";
import { isIosDevice, isStandalone } from "@/lib/pwa";

type PermissionState = NotificationPermission | "unsupported";

const PERMISSION_LABEL: Record<PermissionState, string> = {
  granted: "허용됨",
  denied: "차단됨",
  default: "아직 묻지 않음",
  unsupported: "지원하지 않는 브라우저",
};

/**
 * 오늘의 운세 알림 설정 — 기본 OFF, 사용자가 직접 켜고 시간을 정합니다.
 * 외부 푸시 서버 없이 브라우저 알림으로만 동작해 추가 비용이 없습니다.
 */
export default function NotificationSettings() {
  const { personal } = useSajuProfiles();
  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState<PermissionState>("default");
  const [settings, setSettings] = useState<NotifySettings>(loadNotifySettings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setSupported(notifySupported());
    setPermission(notifyPermission());
    setSettings(loadNotifySettings());
    setIos(isIosDevice());
    setInstalled(isStandalone());
    const sync = () => setSettings(loadNotifySettings());
    const onPermission = () => setPermission(notifyPermission());
    window.addEventListener("dalseodang:notify-changed", sync);
    document.addEventListener("visibilitychange", onPermission);
    return () => {
      window.removeEventListener("dalseodang:notify-changed", sync);
      document.removeEventListener("visibilitychange", onPermission);
    };
  }, []);

  const enable = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await requestNotifyPermission();
      setPermission(result);
      if (result !== "granted") {
        setMessage(
          result === "denied"
            ? "브라우저가 알림을 막고 있어요. 주소창 왼쪽의 사이트 설정에서 알림을 '허용'으로 바꾼 뒤 다시 켜 주세요."
            : result === "unsupported"
              ? "이 브라우저는 알림을 지원하지 않아요. 크롬·사파리 최신 버전에서 켜 주세요."
              : "알림 권한을 허용해야 켤 수 있어요.",
        );
        saveNotifySettings({ enabled: false });
        setSettings(loadNotifySettings());
        return;
      }
      // 켠 시각이 오늘 알림 시간을 이미 지났다면, 오늘 것은 건너뛰고 내일부터 보냅니다.
      const now = new Date();
      const passed = kstMinutes(now) >= minutesOf(settings.time);
      saveNotifySettings({ enabled: true, lastSent: passed ? kstDateKey(now) : settings.lastSent });
      setSettings(loadNotifySettings());
      setMessage(
        passed
          ? "알림을 켰어요. 오늘 시간은 지나서 내일부터 알려 드릴게요. 아래에서 미리 받아 볼 수 있어요."
          : "알림을 켰어요. 정한 시간에 오늘의 운세를 알려 드릴게요.",
      );
    } finally {
      setBusy(false);
    }
  }, [settings.lastSent, settings.time]);

  const disable = useCallback(() => {
    saveNotifySettings({ enabled: false });
    setSettings(loadNotifySettings());
    setMessage("알림을 껐어요. 언제든 다시 켤 수 있어요.");
  }, []);

  const changeTime = useCallback((value: string) => {
    saveNotifySettings({ time: normalizeNotifyTime(value) });
    setSettings(loadNotifySettings());
  }, []);

  const preview = useCallback(async () => {
    setMessage(null);
    let current = notifyPermission();
    if (current === "default") {
      current = await requestNotifyPermission();
      setPermission(current);
    }
    if (current !== "granted") {
      setMessage("알림을 미리 받아 보려면 먼저 알림을 허용해 주세요.");
      return;
    }
    const body = personal
      ? `${personal.name || "내"} 님의 오늘 운세를 확인해 보세요. (미리 보기)`
      : "오늘의 운세를 확인해 보세요. (미리 보기)";
    const ok = await showDailyNotification({
      title: "🌙 달서당 — 알림 미리 보기",
      body,
      url: "/today?run=1",
      tag: "dalseodang-preview",
    });
    setMessage(
      ok
        ? "알림을 보냈어요. 화면 위쪽(또는 알림 목록)에서 확인해 보세요."
        : "알림을 보내지 못했어요. 브라우저 알림 권한을 확인해 주세요.",
    );
  }, [personal]);

  const needsIosInstall = ios && !installed;

  return (
    <div className="notify-settings">
      <section className="card">
        <div className="card__head">
          <h2>오늘의 운세 알림</h2>
          <span className={`notify-badge${settings.enabled ? " is-on" : ""}`}>
            {settings.enabled ? "켜짐" : "꺼짐"}
          </span>
        </div>

        <p className="body">
          정한 시간이 되면 <b>오늘의 내 운세 한 줄</b>을 알려 드려요. 켜지 않으면 아무 알림도
          보내지 않아요. 광고·마케팅 알림은 없습니다.
        </p>

        {needsIosInstall ? (
          <div className="notice notice--warn">
            <p className="notice__title">
              <span className="notice__badge" aria-hidden="true">
                📱
              </span>
              아이폰은 먼저 홈 화면에 추가해 주세요
            </p>
            <p>
              iOS 16.4부터 <b>홈 화면에 추가한 달서당</b>에서만 알림을 켤 수 있어요. 사파리의 공유
              버튼 → ‘홈 화면에 추가’ 후 앱으로 열어 다시 켜 주세요.
            </p>
          </div>
        ) : null}

        {!supported ? (
          <p className="form__error" role="alert">
            이 브라우저는 알림 기능을 지원하지 않아요. 크롬·사파리 최신 버전에서 사용해 주세요.
          </p>
        ) : (
          <>
            <div className="notify-row">
              <div>
                <b>매일 오늘의 운세 알림</b>
                <span className="notify-row__sub">
                  브라우저 알림 권한: {PERMISSION_LABEL[permission]}
                </span>
              </div>
              <button
                className={`switch${settings.enabled ? " is-on" : ""}`}
                type="button"
                role="switch"
                aria-checked={settings.enabled}
                aria-label="오늘의 운세 알림"
                disabled={busy || needsIosInstall}
                onClick={() => (settings.enabled ? disable() : void enable())}
              >
                <span className="switch__knob" />
              </button>
            </div>

            <div className="notify-row notify-row--time">
              <div>
                <b>알림 시간</b>
                <span className="notify-row__sub">
                  {settings.enabled
                    ? `다음 알림: ${nextNotifyLabel(settings.time)}`
                    : "켜면 이 시간에 알려 드려요"}
                </span>
              </div>
              <input
                className="input input--time"
                type="time"
                aria-label="알림 시간"
                value={settings.time}
                step={300}
                onChange={(event) => changeTime(event.target.value)}
              />
            </div>

            <div className="notify-presets" role="group" aria-label="자주 쓰는 시간">
              {DEFAULT_NOTIFY_TIMES.map((time) => (
                <button
                  key={time}
                  type="button"
                  className={`tag-chip${settings.time === time ? " is-active" : ""}`}
                  aria-pressed={settings.time === time}
                  onClick={() => changeTime(time)}
                >
                  {time}
                </button>
              ))}
            </div>

            <div className="notify-actions">
              <button className="btn btn--soft btn--sm" type="button" onClick={() => void preview()}>
                지금 미리 받아 보기
              </button>
              <Link className="link" href="/profiles" prefetch={false}>
                {personal ? "내 사주 프로필 보기 →" : "내 사주 저장하고 받기 →"}
              </Link>
            </div>

            {message ? (
              <p className="hint hint--saved" role="status">
                {message}
              </p>
            ) : null}

            <p className="notify-note">
              <b>0원으로 동작하는 범위</b> — 별도 푸시 서버 없이 브라우저 알림만 씁니다. 그래서
              달서당을 <b>열어 둔 동안</b> 또는 <b>그날 처음 열었을 때</b> 시간이 지난 알림을
              보냅니다. 앱을 완전히 닫아 둔 채 정시에 울리는 알림은 유료 푸시 서버가 필요해 지금은
              쓰지 않아요.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
