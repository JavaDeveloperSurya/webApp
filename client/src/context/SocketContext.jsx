import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_URL } from "../utils/api";
import { useAuth } from "./AuthContext";

const SocketContext = createContext();
export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  // presence: { userId: { status, lastSeen } }
  const [presence, setPresence] = useState({});

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem("token");
    const socket = io(API_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("presence:update", ({ userId, status, lastSeen }) => {
      setPresence((p) => ({ ...p, [userId]: { status, lastSeen } }));
    });

    // away after 5 min inactivity
    let idleTimer;
    const resetIdle = () => {
      clearTimeout(idleTimer);
      socket.emit("presence:active");
      idleTimer = setTimeout(() => socket.emit("presence:away"), 5 * 60 * 1000);
    };
    ["mousemove", "keydown", "click", "touchstart"].forEach((e) =>
      window.addEventListener(e, resetIdle)
    );
    resetIdle();

    return () => {
      clearTimeout(idleTimer);
      ["mousemove", "keydown", "click", "touchstart"].forEach((e) =>
        window.removeEventListener(e, resetIdle)
      );
      socket.disconnect();
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, presence, setPresence }}>
      {children}
    </SocketContext.Provider>
  );
};
