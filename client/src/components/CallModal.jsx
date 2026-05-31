import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import { formatDuration } from "../utils/helpers";
import {
  Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Monitor, Camera,
} from "./Icons";

export default function CallModal({ rtc }) {
  const {
    callState, callInfo, localStream, remoteStream, muted, cameraOff, sharing,
    endCall, toggleMute, toggleCamera, switchCamera, toggleScreenShare,
  } = rtc;
  const localRef = useRef();
  const remoteRef = useRef();
  const [seconds, setSeconds] = useState(0);
  const startRef = useRef(null);

  const isVideo = callInfo?.type === "video";
  const peer = callInfo?.peer || {};

  useEffect(() => {
    if (localRef.current && localStream) localRef.current.srcObject = localStream;
  }, [localStream]);
  useEffect(() => {
    if (remoteRef.current && remoteStream) remoteRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  // timer when ongoing
  useEffect(() => {
    if (callState === "ongoing") {
      startRef.current = Date.now();
      const t = setInterval(() => setSeconds(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
      return () => clearInterval(t);
    }
  }, [callState]);

  const hangup = () => endCall(seconds);

  const pip = async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (remoteRef.current) await remoteRef.current.requestPictureInPicture();
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-tg-dark flex flex-col">
      {/* Video area */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {isVideo && remoteStream ? (
          <video ref={remoteRef} autoPlay playsInline onDoubleClick={pip}
            className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center">
            <div className={callState === "calling" ? "animate-pulsering" : ""}>
              <Avatar user={peer} size={140} />
            </div>
            <h2 className="text-2xl font-semibold mt-6">{peer.username}</h2>
            <p className="text-tg-muted mt-1">
              {callState === "calling" ? "Ringing…" : isVideo ? "" : formatDuration(seconds)}
            </p>
          </div>
        )}

        {/* status overlay */}
        <div className="absolute top-5 left-0 right-0 text-center">
          {callState === "ongoing" && (
            <span className="bg-black/40 px-3 py-1 rounded-full text-sm">{formatDuration(seconds)}</span>
          )}
        </div>

        {/* local PiP */}
        {isVideo && localStream && (
          <video ref={localRef} autoPlay playsInline muted
            className="absolute bottom-28 right-4 w-28 h-40 object-cover rounded-xl border-2 border-white/20 shadow-lg" />
        )}
      </div>

      {/* Controls */}
      <div className="pb-10 pt-6 flex items-center justify-center gap-4 md:gap-6 bg-gradient-to-t from-black/60 to-transparent">
        <Ctrl active={!muted} onClick={toggleMute} on={<Mic />} off={<MicOff />} label="Mic" />
        {isVideo && (
          <>
            <Ctrl active={!cameraOff} onClick={toggleCamera} on={<Video />} off={<VideoOff />} label="Cam" />
            <Ctrl active onClick={switchCamera} on={<Camera />} label="Flip" />
            <Ctrl active={sharing} onClick={toggleScreenShare} on={<Monitor />} label="Share" highlight={sharing} />
          </>
        )}
        <button onClick={hangup} className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white shadow-lg">
          <PhoneOff size={28} />
        </button>
      </div>
    </div>
  );
}

function Ctrl({ active, onClick, on, off, label, highlight }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <button onClick={onClick}
        className={`w-14 h-14 rounded-full flex items-center justify-center transition ${
          highlight ? "bg-[var(--accent)] text-white" : active ? "bg-white/15 text-white hover:bg-white/25" : "bg-white text-tg-dark"
        }`}>
        {active ? on : off || on}
      </button>
      <span className="text-[11px] text-tg-muted">{label}</span>
    </div>
  );
}
