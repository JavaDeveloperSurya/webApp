import { useEffect, useRef } from "react";
import Avatar from "./Avatar";
import { Phone, PhoneOff, Video } from "./Icons";

export default function IncomingCall({ rtc }) {
  const { callInfo, acceptCall, rejectCall } = rtc;
  const ringRef = useRef();

  useEffect(() => {
    // ringtone using WebAudio loop
    let ctx, osc, interval;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const beep = () => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = 480;
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
        o.start(); o.stop(ctx.currentTime + 0.5);
      };
      beep();
      interval = setInterval(beep, 1200);
    } catch {}
    return () => { clearInterval(interval); ctx?.close(); };
  }, []);

  const peer = callInfo?.peer || {};

  return (
    <div className="fixed inset-0 z-50 bg-tg-dark/95 flex flex-col items-center justify-center">
      <div className="animate-pulsering"><Avatar user={peer} size={120} /></div>
      <h2 className="text-2xl font-semibold mt-6">{peer.username || "Unknown"}</h2>
      <p className="text-tg-muted mt-1">
        Incoming {callInfo?.type === "video" ? "video" : "audio"} call…
      </p>

      <div className="flex gap-16 mt-16">
        <div className="flex flex-col items-center gap-2">
          <button onClick={rejectCall} className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white shadow-lg hover:bg-red-600">
            <PhoneOff size={28} />
          </button>
          <span className="text-xs text-tg-muted">Decline</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <button onClick={acceptCall} className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg hover:bg-green-600 animate-bounce">
            {callInfo?.type === "video" ? <Video size={28} /> : <Phone size={28} />}
          </button>
          <span className="text-xs text-tg-muted">Accept</span>
        </div>
      </div>
    </div>
  );
}
