import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useWebRTC } from "../hooks/useWebRTC";
import { useNotifications } from "../hooks/useNotifications";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import CallModal from "../components/CallModal";
import IncomingCall from "../components/IncomingCall";
import { getOtherMember } from "../utils/helpers";

export default function ChatApp() {
  const { user } = useAuth();
  const { socket, presence, setPresence } = useSocket();
  const { requestPermission, playSound, notify } = useNotifications();

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingMap, setTypingMap] = useState({}); // chatId -> bool
  const [showSidebar, setShowSidebar] = useState(true);
  const activeChatRef = useRef(null);

  const rtc = useWebRTC(socket, user._id);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // load chats
  const loadChats = useCallback(() => {
    api.get("/chats").then((res) => setChats(res.data));
  }, []);

  useEffect(() => {
    loadChats();
    requestPermission();
  }, [loadChats, requestPermission]);

  // seed presence from loaded chats
  useEffect(() => {
    const ids = chats.flatMap((c) => c.members.map((m) => m._id));
    const seed = {};
    chats.forEach((c) =>
      c.members.forEach((m) => {
        if (m._id !== user._id)
          seed[m._id] = { status: m.isOnline ? "online" : "offline", lastSeen: m.lastSeen };
      })
    );
    setPresence((p) => ({ ...seed, ...p }));
  }, [chats, user._id, setPresence]);

  // open a chat
  const openChat = useCallback(async (chat) => {
    setActiveChat(chat);
    setShowSidebar(false);
    const res = await api.get(`/messages/${chat._id}?limit=30`);
    setMessages(res.data);
    // mark read
    const other = getOtherMember(chat, user._id);
    socket?.emit("message:read", { chatId: chat._id, to: other._id });
    setChats((prev) =>
      prev.map((c) => (c._id === chat._id ? { ...c, unread: 0 } : c))
    );
  }, [socket, user._id]);

  // start chat from search
  const startChatWith = useCallback(async (userToChat) => {
    const res = await api.post("/chats", { userId: userToChat._id });
    const chat = res.data;
    setChats((prev) => {
      if (prev.find((c) => c._id === chat._id)) return prev;
      return [chat, ...prev];
    });
    openChat(chat);
  }, [openChat]);

  // ---- SOCKET LISTENERS ----
  useEffect(() => {
    if (!socket) return;

    const onNew = ({ message, chatId, tempId }) => {
      const active = activeChatRef.current;
      const isMine = message.sender._id === user._id;

      // update message list if chat open
      if (active && active._id === chatId) {
        setMessages((prev) => {
          if (tempId) {
            const idx = prev.findIndex((m) => m._id === tempId);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = message;
              return copy;
            }
          }
          if (prev.find((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        if (!isMine) {
          const other = getOtherMember(active, user._id);
          socket.emit("message:read", { chatId, to: other._id });
          socket.emit("message:delivered", { messageId: message._id, chatId, to: message.sender._id });
        }
      } else if (!isMine) {
        // notification + unread badge
        playSound();
        notify(message.sender.username, previewText(message), message.sender.avatar);
        socket.emit("message:delivered", { messageId: message._id, chatId, to: message.sender._id });
      }

      // update chat list preview + ordering
      setChats((prev) => {
        const exists = prev.find((c) => c._id === chatId);
        if (!exists) {
          loadChats();
          return prev;
        }
        const updated = prev.map((c) =>
          c._id === chatId
            ? {
                ...c,
                lastMessage: message,
                unread:
                  active && active._id === chatId ? 0 : isMine ? c.unread : (c.unread || 0) + 1,
              }
            : c
        );
        return [...updated].sort((a, b) =>
          new Date(b.lastMessage?.createdAt || b.updatedAt) -
          new Date(a.lastMessage?.createdAt || a.updatedAt)
        );
      });
    };

    const onDelivered = ({ messageId, chatId }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId && m.status !== "read" ? { ...m, status: "delivered" } : m))
      );
    };
    const onRead = ({ chatId }) => {
      const active = activeChatRef.current;
      if (active?._id === chatId)
        setMessages((prev) =>
          prev.map((m) => (m.sender._id === user._id ? { ...m, status: "read" } : m))
        );
    };
    const onReact = ({ messageId, reactions }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    const onPin = ({ messageId, isPinned }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, isPinned } : m)));
    const onDelete = ({ messageId, forEveryone }) =>
      setMessages((prev) =>
        forEveryone
          ? prev.map((m) => (m._id === messageId ? { ...m, deletedForEveryone: true } : m))
          : prev.filter((m) => m._id !== messageId)
      );
    const onEdit = ({ messageId, content, editedAt }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, content, editedAt } : m)));

    const onTypingStart = ({ chatId }) => setTypingMap((t) => ({ ...t, [chatId]: true }));
    const onTypingStop = ({ chatId }) => setTypingMap((t) => ({ ...t, [chatId]: false }));

    socket.on("message:new", onNew);
    socket.on("message:delivered", onDelivered);
    socket.on("message:read", onRead);
    socket.on("message:react", onReact);
    socket.on("message:pin", onPin);
    socket.on("message:delete", onDelete);
    socket.on("message:edit", onEdit);
    socket.on("typing:start", onTypingStart);
    socket.on("typing:stop", onTypingStop);

    return () => {
      socket.off("message:new", onNew);
      socket.off("message:delivered", onDelivered);
      socket.off("message:read", onRead);
      socket.off("message:react", onReact);
      socket.off("message:pin", onPin);
      socket.off("message:delete", onDelete);
      socket.off("message:edit", onEdit);
      socket.off("typing:start", onTypingStart);
      socket.off("typing:stop", onTypingStop);
    };
  }, [socket, user._id, playSound, notify, loadChats]);

  const totalUnread = chats.reduce((sum, c) => sum + (c.unread || 0), 0);
  useEffect(() => {
    document.title = totalUnread > 0 ? `(${totalUnread}) Telegrim` : "Telegrim — Chat";
  }, [totalUnread]);

  return (
    <div className="h-screen flex overflow-hidden bg-tg-dark text-tg-text">
      <div
        className={`${
          showSidebar ? "flex" : "hidden"
        } md:flex w-full md:w-[360px] lg:w-[400px] shrink-0 border-r border-black/20`}
      >
        <Sidebar
          chats={chats}
          presence={presence}
          activeChat={activeChat}
          onOpenChat={openChat}
          onStartChat={startChatWith}
          typingMap={typingMap}
        />
      </div>

      <div className={`${showSidebar ? "hidden" : "flex"} md:flex flex-1`}>
        <ChatWindow
          chat={activeChat}
          messages={messages}
          setMessages={setMessages}
          presence={presence}
          typing={activeChat ? typingMap[activeChat._id] : false}
          onBack={() => setShowSidebar(true)}
          rtc={rtc}
        />
      </div>

      {/* Call overlays */}
      {rtc.callState === "incoming" && <IncomingCall rtc={rtc} />}
      {(rtc.callState === "calling" || rtc.callState === "ongoing") && <CallModal rtc={rtc} />}
    </div>
  );
}

function previewText(m) {
  if (m.deletedForEveryone) return "Message deleted";
  switch (m.type) {
    case "image": return "📷 Photo";
    case "video": return "🎥 Video";
    case "audio": return "🎤 Voice message";
    case "file": return "📎 " + (m.mediaMeta?.name || "File");
    case "gif": return "GIF";
    default: return m.content;
  }
}
