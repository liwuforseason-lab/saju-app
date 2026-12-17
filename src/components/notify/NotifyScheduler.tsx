"use client";

import { useEffect, useRef } from "react";
import { useSajuProfiles } from "@/components/auth/useSajuProfiles";
import {
  kstDateKey,
  kstMinutes,
  loadNotifySettings,
  minutesOf,
  notifyPermission,
  saveNotifySettings,
  showDailyNotification,
} from "@/lib/notify";
import { profileToForm } from "@/lib/saju-profiles";

/**
 * 하루 한 번 '오늘의 운세' 알림을 띄우는 감시자.
 *
 * 사용자가 알림을 켰고 브라우저 권한이 허용된 경우에만 동작합니다.
 * 정한 시간이 지났는데 오늘 아직 보내지 않았으면 알림을 보내고, 그 뒤로는
 * 1분마다 확인합니다(달서당을 열어 둔 동안). 사이트를 닫아 두면 정시에 울리지 않습니다.
 */
export default function NotifyScheduler() {
  const { personal, loading } = useSajuProfiles();
  const stateRef = useRef({ personal, loading });
  const tickRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    stateRef.current = { personal, loading };
  }, [personal, loading]);

  useEffect(() => {
    let stopped = false;

    const tick = async () => {
      if (stopped) return;
      const settings = loadNotifySettings();
      if (!settings.enabled) return;
      if (notifyPermission() !== "granted") return;

      const now = new Date();
      const todayKey = kstDateKey(now);
      if (settings.lastSent === todayKey) return;
      if (kstMinutes(now) < minutesOf(settings.time)) return;
      // 프로필을 아직 읽는 중이면 이름·점수를 넣을 수 있으니 잠시 기다립니다.
      if (stateRef.current.loading) return;

      let body = "오늘의 기운을 확인해 보세요. 무료로 바로 볼 수 있어요.";
      const profile = stateRef.current.personal;
      if (profile) {
        try {
          const { Saju } = await import("@/lib/saju");
          const form = profileToForm(profile);
          const result = Saju.computeSaju({
            name: form.name.trim(),
            gender: form.gender,
            calendar: form.calendar,
            leap: form.calendar === "lunar" ? form.leap : false,
            year: form.year,
            month: form.month,
            day: form.day,
            timeIndex: form.timeIndex,
          });
          const today = result.today;
          if (today) {
            const who = profile.name ? `${profile.name} 님` : "내";
            const headline = today.summary?.headline ?? today.text;
            body = `${who} 오늘 ${today.score}점 (${today.band.label}) — ${headline}`;
          }
        } catch {
          /* 계산이 안 되면 기본 문구로 보냅니다. */
        }
      }

      const ok = await showDailyNotification({
        title: "🌙 달서당 — 오늘의 운세",
        body,
        url: "/today?run=1",
      });
      if (ok) saveNotifySettings({ lastSent: todayKey });
    };

    tickRef.current = tick;
    void tick();
    const timer = window.setInterval(() => void tick(), 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // 프로필을 다 읽은 뒤(이름·점수를 넣을 수 있게 된 뒤) 한 번 더 확인합니다.
  useEffect(() => {
    if (loading) return;
    void tickRef.current();
  }, [loading, personal]);

  return null;
}
