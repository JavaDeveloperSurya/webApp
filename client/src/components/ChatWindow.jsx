import { useEffect, useRef, useState, useCallback } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import Avatar from "./Avatar";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import MediaGallery from "./MediaGallery";
import ImageViewer from "./ImageViewer";
import {
  getOtherMember, lastSeenText, formatDateSeparator,
} from "../utils/helpers";
import { ArrowLeft, Phone, Video, Search, X, Pin, Image, Dots, BellOff, Bell } from "./Icons";

export default function ChatWindow({ chat, messages, setMessages, presence, typing, onBack, rtc }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [showGallery, setShowGallery] = useState(false);
  const [viewer, setViewer] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [muted, setMuted] = useState(false);
  const bottomRef = useRef();
  const listRef = useRef();

  const other = chat ? getOtherMember(chat, user._id) : null;
  const isOnline = other && presence[other._id]?.status === "online";
  const status = other && presence[other._id]?.status;

  // scroll to bottom on new messages
  useEffect(() => {
    if (!loadingMore) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, typing]);

  // reset when chat changes
  useEffect(() => {
    setReplyTo(null);
    setEditing(null);
    setHasMore(true);
    setSearchOpen(false);
    setSearchQ("");
  }, [chat?._id]);

  // infinite scroll up
  const onScroll = useCallback(async () => {
    const el = listRef.current;
    if (!el || el.scrollTop > 60 || loadingMore || !hasMore || messages.length === 0) return;
    setLoadingMore(true);
    const oldest = messages[0].createdAt;
    const prevHeight = el.scrollHeight;
    try {
      const res = await api.get(`/messages/${chat._id}?before=${oldest}&limit=30`);
      if (res.data.length === 0) setHasMore(false);
      else {
        setMessages((m) => [...res.data, ...m]);
        requestAnimationFrame(() => {
          el.scrollTop = el.scrollHeight - prevHeight;
        });
      }
    } finally {
      setLoadingMore(false);
    }
  }, [chat, messages, loadingMore, hasMore, setMessages]);

  const pinned = messages.filter((m) => m.isPinned && !m.deletedForEveryone);

  const startCall = (type) => {
    rtc.startCall(other, type, chat._id, {
      _id: user._id, username: user.username, avatar: user.avatar, avatarColor: user.avatarColor,
    });
  };

  const toggleMute = async () => {
    const dur = muted ? 0 : -1;
    await api.put(`/users/mute/${chat._id}`, { duration: dur });
    setMuted(!muted);
  };

  if (!chat)
    return (
      <div className="flex-1 chat-bg flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block px-5 py-2 rounded-full bg-black/30 text-tg-muted text-sm">
            Select a chat to start messaging
          </div>
        </div>
      </div>
    );

  const filtered = searchQ.trim()
    ? messages.filter((m) => m.type === "text" && m.content.toLowerCase().includes(searchQ.toLowerCase()))
    : messages;

  return (
    <div className="flex-1 flex flex-col chat-bg relative">
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-2 bg-tg-panel border-b border-black/20 z-10">
        <button onClick={onBack} className="md:hidden text-tg-muted"><ArrowLeft /></button>
        <Avatar user={other} size={42} online={isOnline} showStatus />
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{other.username}</div>
          <div className="text-xs text-tg-muted">
            {typing ? <span style={{ color: "var(--accent)" }}>typing…</span>
              : status === "away" ? "away"
              : lastSeenText(isOnline, presence[other._id]?.lastSeen || other.lastSeen)}
          </div>
        </div>
        <button onClick={() => startCall("audio")} className="p-2 text-tg-muted hover:text-tg-text" title="Audio call"><Phone size={20} /></button>
        <button onClick={() => startCall("video")} className="p-2 text-tg-muted hover:text-tg-text" title="Video call"><Video size={20} /></button>
        <button onClick={() => setSearchOpen((s) => !s)} className="p-2 text-tg-muted hover:text-tg-text" title="Search"><Search size={20} /></button>
        <button onClick={() => setShowGallery(true)} className="p-2 text-tg-muted hover:text-tg-text" title="Media"><Image size={20} /></button>
        <button onClick={toggleMute} className="p-2 text-tg-muted hover:text-tg-text" title="Mute">{muted ? <BellOff size={20} /> : <Bell size={20} />}</button>
      </div>

      {/* Search bar */}
      {searchOpen && (
        <div className="bg-tg-panel px-3 py-2 border-b border-black/20 flex items-center gap-2">
          <Search size={16} className="text-tg-muted" />
          <input autoFocus value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search in chat..." className="flex-1 bg-transparent outline-none text-sm" />
          <button onClick={() => { setSearchOpen(false); setSearchQ(""); }}><X size={16} /></button>
        </div>
      )}

      {/* Pinned banner */}
      {pinned.length > 0 && !searchOpen && (
        <div className="bg-tg-panel/90 px-4 py-2 border-b border-black/20 flex items-center gap-2 text-sm">
          <Pin size={14} style={{ color: "var(--accent)" }} />
          <span className="truncate text-tg-muted">{pinned[pinned.length - 1].content || "Pinned message"}</span>
        </div>
      )}

      {/* Messages */}
      <div ref={listRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-2 md:px-6 py-3 space-y-1">
        {loadingMore && <div className="text-center text-xs text-tg-muted py-2">Loading…</div>}
        {!hasMore && messages.length > 0 && (
          <div className="text-center text-xs text-tg-muted py-2">Beginning of conversation</div>
        )}
        {filtered.map((m, i) => {
          const prev = filtered[i - 1];
          const showDate = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          return (
            <div key={m._id}>
              {showDate && (
                <div className="flex justify-center my-3">
                  <span className="text-xs bg-black/30 text-tg-text/80 px-3 py-1 rounded-full">
                    {formatDateSeparator(m.createdAt)}
                  </span>
                </div>
              )}
              <MessageBubble
                message={m}
                isMine={(m.sender._id || m.sender) === user._id}
                chat={chat}
                other={other}
                onReply={() => setReplyTo(m)}
                onEdit={() => setEditing(m)}
                onViewImage={(url, type) => setViewer({ url, type })}
              />
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageInput
        chat={chat}
        other={other}
        setMessages={setMessages}
        replyTo={replyTo}
        clearReply={() => setReplyTo(null)}
        editing={editing}
        clearEditing={() => setEditing(null)}
      />

      {showGallery && <MediaGallery chatId={chat._id} onClose={() => setShowGallery(false)} onView={(url, type) => setViewer({ url, type })} />}
      {viewer && <ImageViewer url={viewer.url} type={viewer.type} onClose={() => setViewer(null)} />}
    </div>
  );
}
