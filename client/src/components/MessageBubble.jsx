import { useState, useRef, useEffect } from "react";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import VoicePlayer from "./VoicePlayer";
import { formatTime, formatBytes } from "../utils/helpers";
import { Check, DoubleCheck, Reply, Trash, Pin, Copy, Edit, Download, File, Play } from "./Icons";

const QUICK = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export default function MessageBubble({ message, isMine, chat, other, onReply, onEdit, onViewImage }) {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [reactBar, setReactBar] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) { setMenu(false); setReactBar(false); } };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const emit = (event, data) => socket?.emit(event, { ...data, chatId: chat._id, to: other._id });

  const react = (emoji) => { emit("message:react", { messageId: message._id, emoji }); setReactBar(false); setMenu(false); };
  const pin = () => { emit("message:pin", { messageId: message._id, pin: !message.isPinned }); setMenu(false); };
  const del = (forEveryone) => { emit("message:delete", { messageId: message._id, forEveryone }); setMenu(false); };
  const copy = () => { navigator.clipboard.writeText(message.content); setMenu(false); };

  if (message.deletedForEveryone)
    return (
      <div className={`flex ${isMine ? "justify-end" : "justify-start"} px-1`}>
        <div className="text-xs italic text-tg-muted bg-black/20 px-3 py-1.5 rounded-2xl my-0.5">
          🚫 This message was deleted
        </div>
      </div>
    );

  const reactions = groupReactions(message.reactions);
  const ticks = isMine && (
    <span className="inline-flex items-center ml-1">
      {message.status === "read" ? <DoubleCheck size={15} className="text-sky-400" />
        : message.status === "delivered" ? <DoubleCheck size={15} className="text-tg-muted" />
        : <Check size={15} className="text-tg-muted" />}
    </span>
  );

  return (
    <div className={`group flex ${isMine ? "justify-end" : "justify-start"} px-1`} ref={ref}>
      <div className="relative max-w-[85%] md:max-w-[65%]">
        {/* hover actions */}
        <div className={`absolute -top-2 ${isMine ? "left-0 -translate-x-full pr-1" : "right-0 translate-x-full pl-1"} opacity-0 group-hover:opacity-100 flex gap-1 transition`}>
          <button onClick={() => setReactBar((v) => !v)} className="bg-tg-panel rounded-full p-1.5 text-tg-muted hover:text-tg-text shadow">😊</button>
          <button onClick={onReply} className="bg-tg-panel rounded-full p-1.5 text-tg-muted hover:text-tg-text shadow"><Reply size={15} /></button>
          <button onClick={() => setMenu((v) => !v)} className="bg-tg-panel rounded-full p-1.5 text-tg-muted hover:text-tg-text shadow">⋯</button>
        </div>

        {/* quick reactions bar */}
        {reactBar && (
          <div className={`absolute -top-11 ${isMine ? "right-0" : "left-0"} bg-tg-panel rounded-full px-2 py-1 flex gap-1 shadow-lg z-20 animate-pop`}>
            {QUICK.map((e) => (
              <button key={e} onClick={() => react(e)} className="text-xl hover:scale-125 transition">{e}</button>
            ))}
          </div>
        )}

        {/* context menu */}
        {menu && (
          <div className={`absolute top-6 ${isMine ? "right-0" : "left-0"} bg-tg-panel rounded-xl py-1 shadow-xl z-30 w-44 text-sm animate-pop`}>
            <MenuItem icon={<Reply size={15} />} label="Reply" onClick={() => { onReply(); setMenu(false); }} />
            {message.type === "text" && <MenuItem icon={<Copy size={15} />} label="Copy" onClick={copy} />}
            {isMine && message.type === "text" && <MenuItem icon={<Edit size={15} />} label="Edit" onClick={() => { onEdit(); setMenu(false); }} />}
            <MenuItem icon={<Pin size={15} />} label={message.isPinned ? "Unpin" : "Pin"} onClick={pin} />
            <MenuItem icon={<Trash size={15} />} label="Delete for me" onClick={() => del(false)} danger />
            {isMine && <MenuItem icon={<Trash size={15} />} label="Delete for everyone" onClick={() => del(true)} danger />}
          </div>
        )}

        <div className={`rounded-2xl px-2.5 py-1.5 ${isMine ? "rounded-br-md text-white" : "rounded-bl-md bg-tg-bubbleIn"}`}
          style={isMine ? { background: "var(--accent)" } : {}}>
          {/* reply quote */}
          {message.replyTo && (
            <div className="border-l-2 pl-2 mb-1 text-xs opacity-90 bg-black/15 rounded py-1 pr-2"
              style={{ borderColor: isMine ? "#fff" : "var(--accent)" }}>
              <div className="font-semibold">{message.replyTo.sender?.username}</div>
              <div className="truncate opacity-80">{message.replyTo.content || `[${message.replyTo.type}]`}</div>
            </div>
          )}

          {/* media */}
          {(message.type === "image" || message.type === "gif") && (
            <img src={message.mediaUrl} alt="" onClick={() => onViewImage(message.mediaUrl, "image")}
              className="rounded-lg max-h-72 cursor-pointer object-cover mb-1" loading="lazy" />
          )}
          {message.type === "video" && (
            <div className="relative mb-1">
              <video src={message.mediaUrl} controls className="rounded-lg max-h-72 w-full" />
            </div>
          )}
          {message.type === "audio" && <VoicePlayer url={message.mediaUrl} duration={message.mediaMeta?.duration} mine={isMine} />}
          {message.type === "file" && (
            <a href={message.mediaUrl} target="_blank" rel="noreferrer" download
              className="flex items-center gap-3 py-1 pr-2 hover:opacity-90">
              <div className="p-2 rounded-full bg-black/20"><File size={20} /></div>
              <div className="min-w-0">
                <div className="text-sm truncate">{message.mediaMeta?.name || "File"}</div>
                <div className="text-xs opacity-70">{formatBytes(message.mediaMeta?.size)}</div>
              </div>
              <Download size={18} className="ml-1 opacity-70" />
            </a>
          )}

          {/* text */}
          {message.content && (
            <div className="whitespace-pre-wrap break-words text-[15px] leading-snug">{message.content}</div>
          )}

          {/* meta */}
          <div className={`flex items-center justify-end gap-0.5 text-[10px] mt-0.5 ${isMine ? "text-white/70" : "text-tg-muted"}`}>
            {message.editedAt && <span className="mr-1">edited</span>}
            {formatTime(message.createdAt)}
            {ticks}
          </div>
        </div>

        {/* reactions */}
        {reactions.length > 0 && (
          <div className={`flex gap-1 mt-1 ${isMine ? "justify-end" : "justify-start"}`}>
            {reactions.map((r) => (
              <button key={r.emoji} onClick={() => react(r.emoji)}
                className="bg-tg-panel rounded-full px-2 py-0.5 text-xs flex items-center gap-1 shadow-sm hover:scale-105 transition">
                <span>{r.emoji}</span><span className="text-tg-muted">{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-tg-panel2 ${danger ? "text-red-400" : ""}`}>
      {icon}<span>{label}</span>
    </button>
  );
}

function groupReactions(reactions = []) {
  const map = {};
  reactions.forEach((r) => { map[r.emoji] = (map[r.emoji] || 0) + 1; });
  return Object.entries(map).map(([emoji, count]) => ({ emoji, count }));
}
