import { useRef, useState, useEffect } from "react";
import { Play, Pause } from "./Icons";
import { formatDuration } from "../utils/helpers";

// pseudo-random but stable waveform bars
const BARS = Array.from({ length: 28 }, (_, i) => 0.3 + Math.abs(Math.sin(i * 1.3)) * 0.7);

export default function VoicePlayer({ url, duration = 0, mine }) {
  const audioRef = useRef();
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cur, setCur] = useState(0);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      setProgress(a.duration ? a.currentTime / a.duration : 0);
      setCur(a.currentTime);
    };
    const onEnd = () => { setPlaying(false); setProgress(0); setCur(0); };
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    return () => { a.removeEventListener("timeupdate", onTime); a.removeEventListener("ended", onEnd); };
  }, []);

  const toggle = () => {
    const a = audioRef.current;
    if (playing) a.pause();
    else a.play();
    setPlaying(!playing);
  };

  return (
    <div className="flex items-center gap-2 py-1 min-w-[180px]">
      <button onClick={toggle} className={`p-2 rounded-full ${mine ? "bg-white/20" : "bg-black/20"}`}>
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <div className="flex items-center gap-[2px] h-7 flex-1">
        {BARS.map((h, i) => (
          <div key={i} className="wf-bar transition-opacity"
            style={{ height: `${h * 100}%`, opacity: i / BARS.length <= progress ? 1 : 0.35 }} />
        ))}
      </div>
      <span className="text-[10px] opacity-70 w-8 text-right">
        {formatDuration(playing || cur ? cur : duration)}
      </span>
      <audio ref={audioRef} src={url} preload="metadata" />
    </div>
  );
}
