import { useRef, useState } from "react";

export function useVoiceRecorder() {
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const startTimeRef = useRef(0);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef(null);

  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;
    const mr = new MediaRecorder(stream);
    chunksRef.current = [];
    mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
    mr.start();
    recorderRef.current = mr;
    startTimeRef.current = Date.now();
    setRecording(true);
    setSeconds(0);
    timerRef.current = setInterval(
      () => setSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000)),
      250
    );
  };

  const stop = () =>
    new Promise((resolve) => {
      const mr = recorderRef.current;
      if (!mr) return resolve(null);
      mr.onstop = () => {
        clearInterval(timerRef.current);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const duration = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setRecording(false);
        resolve({ blob, duration });
      };
      mr.stop();
    });

  const cancel = () => {
    clearInterval(timerRef.current);
    recorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    chunksRef.current = [];
    setRecording(false);
    setSeconds(0);
  };

  return { recording, seconds, start, stop, cancel };
}
