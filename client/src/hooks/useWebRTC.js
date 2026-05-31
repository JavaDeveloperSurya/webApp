import { useCallback, useEffect, useRef, useState } from "react";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    // Add TURN here for reliable NAT traversal (see DEPLOYMENT.md):
    // { urls: "turn:YOUR_TURN_HOST:3478", username: "user", credential: "pass" },
  ],
};

/**
 * Manages a 1-1 WebRTC call. Signaling relayed via Socket.IO.
 */
export function useWebRTC(socket, myId) {
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenTrackRef = useRef(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callState, setCallState] = useState("idle"); // idle|calling|incoming|ongoing
  const [callInfo, setCallInfo] = useState(null); // { callId, peerId, type, peer }
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const pendingCandidates = useRef([]);

  const createPC = useCallback(
    (peerId, callId) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pc.onicecandidate = (e) => {
        if (e.candidate)
          socket.emit("webrtc:ice-candidate", { to: peerId, candidate: e.candidate, callId });
      };
      pc.ontrack = (e) => setRemoteStream(e.streams[0]);
      pcRef.current = pc;
      return pc;
    },
    [socket]
  );

  const getMedia = async (video) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: video ? { facingMode: "user" } : false,
    });
    localStreamRef.current = stream;
    setLocalStream(stream);
    return stream;
  };

  // --- Caller starts a call ---
  const startCall = useCallback(
    async (peer, type, chatId, callerInfo) => {
      const callId = `${myId}-${peer._id}-${Date.now()}`;
      setCallInfo({ callId, peerId: peer._id, type, peer });
      setCallState("calling");
      socket.emit("call:initiate", { to: peer._id, type, chatId, callerInfo });

      const stream = await getMedia(type === "video");
      const pc = createPC(peer._id, callId);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("webrtc:offer", { to: peer._id, offer, callId });
    },
    [socket, myId, createPC]
  );

  // --- Callee accepts ---
  const acceptCall = useCallback(async () => {
    if (!callInfo) return;
    setCallState("ongoing");
    socket.emit("call:accept", { callId: callInfo.callId, to: callInfo.peerId });
    await getMedia(callInfo.type === "video");
  }, [callInfo, socket]);

  const rejectCall = useCallback(() => {
    if (callInfo) socket.emit("call:reject", { callId: callInfo.callId, to: callInfo.peerId });
    cleanup();
  }, [callInfo, socket]);

  const endCall = useCallback(
    (duration = 0) => {
      if (callInfo)
        socket.emit("call:end", { callId: callInfo.callId, to: callInfo.peerId, duration });
      cleanup();
    },
    [callInfo, socket]
  );

  const cleanup = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenTrackRef.current?.stop();
    localStreamRef.current = null;
    screenTrackRef.current = null;
    pendingCandidates.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setCallState("idle");
    setCallInfo(null);
    setMuted(false);
    setCameraOff(false);
    setSharing(false);
  }, []);

  const toggleMute = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMuted(!track.enabled);
    }
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCameraOff(!track.enabled);
    }
  }, []);

  const switchCamera = useCallback(async () => {
    const current = localStreamRef.current?.getVideoTracks()[0];
    if (!current) return;
    const facing = current.getSettings().facingMode === "user" ? "environment" : "user";
    const newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing } });
    const newTrack = newStream.getVideoTracks()[0];
    const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
    if (sender) await sender.replaceTrack(newTrack);
    current.stop();
    localStreamRef.current.removeTrack(current);
    localStreamRef.current.addTrack(newTrack);
    setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
  }, []);

  const toggleScreenShare = useCallback(async () => {
    const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
    if (!sender) return;
    if (!sharing) {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screen.getVideoTracks()[0];
      screenTrackRef.current = screenTrack;
      await sender.replaceTrack(screenTrack);
      setSharing(true);
      screenTrack.onended = () => restoreCamera(sender);
    } else {
      restoreCamera(sender);
    }
  }, [sharing]);

  const restoreCamera = async (sender) => {
    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    if (camTrack) await sender.replaceTrack(camTrack);
    screenTrackRef.current?.stop();
    screenTrackRef.current = null;
    setSharing(false);
  };

  // --- Signaling listeners ---
  useEffect(() => {
    if (!socket) return;

    const onIncoming = ({ callId, from, type, callerInfo }) => {
      setCallInfo({ callId, peerId: from, type, peer: callerInfo });
      setCallState("incoming");
    };

    const onAccepted = () => setCallState("ongoing");

    const onOffer = async ({ from, offer, callId }) => {
      // create PC and answer (callee side)
      const pc = createPC(from, callId);
      const stream = localStreamRef.current || (await getMedia(callInfoRef.current?.type === "video"));
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      flushCandidates(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("webrtc:answer", { to: from, answer, callId });
    };

    const onAnswer = async ({ answer }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        flushCandidates(pcRef.current);
      }
    };

    const onCandidate = async ({ candidate }) => {
      if (pcRef.current && pcRef.current.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {}
      } else {
        pendingCandidates.current.push(candidate);
      }
    };

    const onRejected = () => cleanup();
    const onEnded = () => cleanup();
    const onUnavailable = () => {
      alert("User is offline.");
      cleanup();
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:accepted", onAccepted);
    socket.on("webrtc:offer", onOffer);
    socket.on("webrtc:answer", onAnswer);
    socket.on("webrtc:ice-candidate", onCandidate);
    socket.on("call:rejected", onRejected);
    socket.on("call:ended", onEnded);
    socket.on("call:unavailable", onUnavailable);

    return () => {
      socket.off("call:incoming", onIncoming);
      socket.off("call:accepted", onAccepted);
      socket.off("webrtc:offer", onOffer);
      socket.off("webrtc:answer", onAnswer);
      socket.off("webrtc:ice-candidate", onCandidate);
      socket.off("call:rejected", onRejected);
      socket.off("call:ended", onEnded);
      socket.off("call:unavailable", onUnavailable);
    };
    // eslint-disable-next-line
  }, [socket, createPC, cleanup]);

  // keep latest callInfo for offer handler
  const callInfoRef = useRef(callInfo);
  useEffect(() => {
    callInfoRef.current = callInfo;
  }, [callInfo]);

  const flushCandidates = (pc) => {
    pendingCandidates.current.forEach((c) => pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}));
    pendingCandidates.current = [];
  };

  return {
    callState,
    callInfo,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    sharing,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
    switchCamera,
    toggleScreenShare,
  };
}
