import { useState, useRef, useEffect, lazy, Suspense } from "react";
import api from "../utils/api";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { formatDuration } from "../utils/helpers";
import { Send, Paperclip, Smile, Mic, X, Reply, Trash, Image, Video, File as FileIcon } from "./Icons";

const EmojiPicker = lazy(() => import("emoji-picker-react"));

export default function MessageInput({ chat, other, setMessages, replyTo, clearReply, editing, clearEditing }) {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const fileRef = useRef();
  const fileType = useRef("file");
  const typingTimer = useRef();
  const isTyping = useRef(false);
  const rec = useVoiceRecorder();

  useEffect(() => {
    if (editing) setText(editing.content || "");
  }, [editing]);

  const emitTyping = () => {
    if (!isTyping.current) {
      isTyping.current = true;
      socket?.emit("typing:start", { chatId: chat._id, to: other._id });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      isTyping.current = false;
      socket?.emit("typing:stop", { chatId: chat._id, to: other._id });
    }, 1500);
  };

  const stopTyping = () => {
    isTyping.current = false;
    clearTimeout(typingTimer.current);
    socket?.emit("typing:stop", { chatId: chat._id, to: other._id });
  };

  const sendText = () => {
    const content = text.trim();
    if (!content) return;
    stopTyping();

    if (editing) {
      socket.emit("message:edit", { messageId: editing._id, chatId: chat._id, to: other._id, content });
      clearEditing();
      setText("");
      return;
    }

    const tempId = "temp-" + Date.now();
    const optimistic = {
      _id: tempId, chat: chat._id, sender: { _id: user._id, username: user.username },
      type: "text", content, status: "sent", createdAt: new Date().toISOString(),
      replyTo: replyTo ? { sender: { username: replyTo.sender.username }, content: replyTo.content, type: replyTo.type } : null,
      reactions: [],
    };
    setMessages((m) => [...m, optimistic]);
    socket.emit("message:send", {
      chatId: chat._id, to: other._id, type: "text", content,
      replyTo: replyTo?._id, tempId,
    });
    setText("");
    clearReply();
  };

  const pickFile = (type) => {
    fileType.current = type;
    const accept = { image: "image/*", video: "video/*", file: "*/*", gif: "image/gif" }[type];
    fileRef.current.accept = accept;
    fileRef.current.click();
    setShowAttach(false);
  };

  const onFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const type = fileType.current === "image" && file.type === "image/gif" ? "gif" : fileType.current;
    await uploadAndSend(file, type);
  };

  const uploadAndSend = async (file, type) => {
    const form = new FormData();
    form.append("file", file);
    form.append("chatId", chat._id);
    form.append("type", type);
    setUploadProgress(0);
    try {
      const res = await api.post("/messages/media", form, {
        onUploadProgress: (e) => setUploadProgress(Math.round((e.loaded / e.total) * 100)),
      });
      socket.emit("message:send", {
        chatId: chat._id, to: other._id, type,
        content: "", mediaUrl: res.data.mediaUrl, mediaMeta: res.data.mediaMeta,
        replyTo: replyTo?._id,
      });
      clearReply();
    } catch (err) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setUploadProgress(null);
    }
  };

  const sendVoice = async () => {
    const result = await rec.stop();
    if (!result) return;
    const file = new File([result.blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
    const form = new FormData();
    form.append("file", file);
    form.append("chatId", chat._id);
    form.append("type", "audio");
    setUploadProgress(0);
    try {
      const res = await api.post("/messages/media", form, {
        onUploadProgress: (e) => setUploadProgress(Math.round((e.loaded / e.total) * 100)),
      });
      socket.emit("message:send", {
        chatId: chat._id, to: other._id, type: "audio",
        mediaUrl: res.data.mediaUrl,
        mediaMeta: { ...res.data.mediaMeta, duration: result.duration },
      });
    } catch (err) {
      alert("Voice upload failed");
    } finally {
      setUploadProgress(null);
    }
  };

  return (
    <div className="bg-tg-panel border-t border-black/20 px-2 md:px-4 py-2 relative">
      {/* upload progress */}
      {uploadProgress !== null && (
        <div className="absolute -top-1 left-0 right-0 h-1 bg-black/20">
          <div className="h-full transition-all" style={{ width: `${uploadProgress}%`, background: "var(--accent)" }} />
        </div>
      )}

      {/* reply / edit preview */}
      {(replyTo || editing) && (
        <div className="flex items-center gap-2 mb-2 bg-tg-panel2 rounded-lg px-3 py-2">
          {editing ? <Send size={16} style={{ color: "var(--accent)" }} /> : <Reply size={16} style={{ color: "var(--accent)" }} />}
          <div className="flex-1 min-w-0 text-sm">
            <div style={{ color: "var(--accent)" }} className="font-medium text-xs">
              {editing ? "Editing" : `Reply to ${replyTo.sender.username}`}
            </div>
            <div className="truncate text-tg-muted">{(editing || replyTo).content || `[${(editing || replyTo).type}]`}</div>
          </div>
          <button onClick={() => { clearReply(); clearEditing(); setText(""); }} className="text-tg-muted"><X size={16} /></button>
        </div>
      )}

      {rec.recording ? (
        <div className="flex items-center gap-3">
          <button onClick={rec.cancel} className="text-red-400 p-2"><Trash /></button>
          <div className="flex-1 flex items-center gap-2 text-red-400">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span>{formatDuration(rec.seconds)}</span>
            <span className="text-tg-muted text-sm">Recording… slide to send</span>
          </div>
          <button onClick={sendVoice} className="p-2.5 rounded-full text-white" style={{ background: "var(--accent)" }}>
            <Send size={20} />
          </button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5">
          <button onClick={() => setShowEmoji((s) => !s)} className="p-2 text-tg-muted hover:text-tg-text"><Smile /></button>

          <div className="relative">
            <button onClick={() => setShowAttach((s) => !s)} className="p-2 text-tg-muted hover:text-tg-text"><Paperclip /></button>
            {showAttach && (
              <div className="absolute bottom-12 left-0 bg-tg-panel rounded-xl py-1 shadow-xl w-44 text-sm z-20 animate-pop">
                <AttachItem icon={<Image size={18} />} label="Photo" onClick={() => pickFile("image")} />
                <AttachItem icon={<Video size={18} />} label="Video" onClick={() => pickFile("video")} />
                <AttachItem icon={<FileIcon size={18} />} label="File / Document" onClick={() => pickFile("file")} />
              </div>
            )}
          </div>

          <textarea
            value={text}
            rows={1}
            onChange={(e) => { setText(e.target.value); emitTyping(); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendText(); } }}
            placeholder="Message"
            className="flex-1 resize-none bg-tg-panel2 rounded-2xl px-4 py-2.5 outline-none max-h-32 text-[15px]"
          />

          {text.trim() ? (
            <button onClick={sendText} className="p-2.5 rounded-full text-white" style={{ background: "var(--accent)" }}>
              <Send size={20} />
            </button>
          ) : (
            <button onClick={rec.start} className="p-2.5 text-tg-muted hover:text-tg-text" title="Record voice"><Mic /></button>
          )}
        </div>
      )}

      {showEmoji && (
        <div className="absolute bottom-16 left-2 z-30">
          <Suspense fallback={<div className="bg-tg-panel p-4 rounded">Loading…</div>}>
            <EmojiPicker theme="dark" onEmojiClick={(e) => { setText((t) => t + e.emoji); }} width={320} height={400} />
          </Suspense>
        </div>
      )}

      <input ref={fileRef} type="file" hidden onChange={onFile} />
    </div>
  );
}

function AttachItem({ icon, label, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-tg-panel2">
      <span style={{ color: "var(--accent)" }}>{icon}</span><span>{label}</span>
    </button>
  );
}
