import { useCallback, useEffect, useRef } from "react";

export function useNotifications() {
  const audioRef = useRef(null);

  useEffect(() => {
    // simple notification beep via WebAudio (no external asset needed)
    audioRef.current = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.value = 660;
        g.gain.setValueAtTime(0.001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        o.start();
        o.stop(ctx.currentTime + 0.3);
      } catch {}
    };
  }, []);

  const requestPermission = useCallback(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const playSound = useCallback(() => {
    if (localStorage.getItem("soundOn") === "false") return;
    audioRef.current?.();
  }, []);

  const notify = useCallback((title, body, icon) => {
    if (document.visibilityState === "visible") return;
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body, icon });
      } catch {}
    }
  }, []);

  return { requestPermission, playSound, notify };
}
