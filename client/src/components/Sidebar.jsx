import { useState, useEffect, useRef } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Avatar from "./Avatar";
import ProfilePanel from "./ProfilePanel";
import { getOtherMember, formatChatTime } from "../utils/helpers";
import { Search, Menu, Moon, Sun, X } from "./Icons";

export default function Sidebar({ chats, presence, activeChat, onOpenChat, onStartChat, typingMap }) {
  const { user } = useAuth();
  const { dark, setDark } = useTheme();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const timer = useRef();

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/users/search?q=${encodeURIComponent(query.trim())}`);
        setResults(res.data);
      } finally {
        setSearching(false);
      }
    }, 300);
  }, [query]);

  const isOnline = (id) => presence[id]?.status === "online";

  return (
    <div className="flex flex-col w-full bg-tg-panel">
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-black/20">
        <button onClick={() => setShowProfile(true)} className="hover:opacity-80">
          <Avatar user={user} size={38} />
        </button>
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-tg-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users..."
            className="w-full bg-tg-panel2 rounded-full pl-9 pr-9 py-2 text-sm outline-none focus:ring-1"
            style={{ "--tw-ring-color": "var(--accent)" }}
          />
          {query && (
            <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-tg-muted">
              <X size={16} />
            </button>
          )}
        </div>
        <button onClick={() => setDark(!dark)} className="p-2 text-tg-muted hover:text-tg-text">
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {query.trim() ? (
          <SearchResults results={results} searching={searching} onStartChat={onStartChat} isOnline={isOnline} />
        ) : chats.length === 0 ? (
          <div className="text-center text-tg-muted mt-20 px-6 text-sm">
            No chats yet. Search a username above to start chatting.
          </div>
        ) : (
          chats.map((chat) => {
            const other = getOtherMember(chat, user._id);
            const last = chat.lastMessage;
            const typing = typingMap[chat._id];
            return (
              <button
                key={chat._id}
                onClick={() => onOpenChat(chat)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-tg-panel2 transition ${
                  activeChat?._id === chat._id ? "bg-tg-hover" : ""
                }`}
              >
                <Avatar user={other} size={50} online={isOnline(other._id)} showStatus />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <span className="font-medium truncate">{other.username}</span>
                    {last && <span className="text-xs text-tg-muted shrink-0 ml-2">{formatChatTime(last.createdAt)}</span>}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-tg-muted truncate">
                      {typing ? (
                        <em style={{ color: "var(--accent)" }}>typing…</em>
                      ) : (
                        <Preview m={last} myId={user._id} />
                      )}
                    </span>
                    {chat.unread > 0 && (
                      <span
                        className="ml-2 shrink-0 text-xs text-white rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center"
                        style={{ background: "var(--accent)" }}
                      >
                        {chat.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {showProfile && <ProfilePanel onClose={() => setShowProfile(false)} />}
    </div>
  );
}

function SearchResults({ results, searching, onStartChat, isOnline }) {
  if (searching) return <div className="p-4 text-tg-muted text-sm">Searching…</div>;
  if (results.length === 0) return <div className="p-4 text-tg-muted text-sm">No users found.</div>;
  return results.map((u) => (
    <button
      key={u._id}
      onClick={() => onStartChat(u)}
      className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-tg-panel2"
    >
      <Avatar user={u} size={46} online={isOnline(u._id)} showStatus />
      <div className="min-w-0">
        <div className="font-medium truncate">{u.username}</div>
        <div className="text-xs text-tg-muted truncate">{u.bio || "Tap to chat"}</div>
      </div>
    </button>
  ));
}

function Preview({ m, myId }) {
  if (!m) return <span>No messages yet</span>;
  if (m.deletedForEveryone) return <em>Message deleted</em>;
  const prefix = m.sender?._id === myId || m.sender === myId ? "You: " : "";
  const map = { image: "📷 Photo", video: "🎥 Video", audio: "🎤 Voice", file: "📎 File", gif: "GIF" };
  return <span>{prefix}{map[m.type] || m.content}</span>;
}
