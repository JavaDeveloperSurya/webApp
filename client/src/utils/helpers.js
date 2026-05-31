import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";

export const initials = (name = "") =>
  name
    .split(/[\s_]+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const formatTime = (date) => format(new Date(date), "HH:mm");

export const formatChatTime = (date) => {
  const d = new Date(date);
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "Yesterday";
  return format(d, "dd/MM/yy");
};

export const formatDateSeparator = (date) => {
  const d = new Date(date);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MMMM d, yyyy");
};

export const lastSeenText = (isOnline, lastSeen) => {
  if (isOnline) return "online";
  if (!lastSeen) return "offline";
  return `last seen ${formatDistanceToNow(new Date(lastSeen), { addSuffix: true })}`;
};

export const formatBytes = (bytes = 0) => {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

export const formatDuration = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export const getOtherMember = (chat, myId) =>
  chat?.members?.find((m) => m._id !== myId) || chat?.members?.[0];
