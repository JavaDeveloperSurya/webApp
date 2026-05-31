import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import Call from "../models/Call.js";

// userId -> Set of socket ids (a user can have multiple tabs/devices)
const online = new Map();

const addSocket = (userId, socketId) => {
  if (!online.has(userId)) online.set(userId, new Set());
  online.get(userId).add(socketId);
};
const removeSocket = (userId, socketId) => {
  const set = online.get(userId);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) online.delete(userId);
};
const isOnline = (userId) => online.has(userId.toString());

export const initSocket = (io) => {
  // Authenticate every socket connection with JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("No token"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (e) {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    addSocket(userId, socket.id);
    socket.join(userId); // personal room for direct events

    // mark online
    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
    broadcastPresence(io, userId, true);

    // ---- PRESENCE ----
    socket.on("presence:get", async (ids, cb) => {
      const result = {};
      for (const id of ids || []) {
        const u = await User.findById(id).select("isOnline lastSeen");
        result[id] = { isOnline: isOnline(id), lastSeen: u?.lastSeen };
      }
      cb?.(result);
    });

    // ---- TYPING ----
    socket.on("typing:start", ({ chatId, to }) => {
      io.to(to).emit("typing:start", { chatId, from: userId });
    });
    socket.on("typing:stop", ({ chatId, to }) => {
      io.to(to).emit("typing:stop", { chatId, from: userId });
    });

    // ---- SEND MESSAGE ----
    socket.on("message:send", async (payload, cb) => {
      try {
        const { chatId, to, type, content, mediaUrl, mediaMeta, replyTo, tempId } = payload;

        const msg = await Message.create({
          chat: chatId,
          sender: userId,
          type: type || "text",
          content: content || "",
          mediaUrl: mediaUrl || "",
          mediaMeta: mediaMeta || {},
          replyTo: replyTo || undefined,
          status: isOnline(to) ? "delivered" : "sent",
          readBy: [userId],
        });

        // update chat lastMessage + unread for recipient
        const chat = await Chat.findById(chatId);
        if (chat) {
          chat.lastMessage = msg._id;
          const prev = chat.unread.get(to.toString()) || 0;
          chat.unread.set(to.toString(), prev + 1);
          await chat.save();
        }

        const full = await Message.findById(msg._id)
          .populate("sender", "username avatar avatarColor")
          .populate({
            path: "replyTo",
            select: "content type sender mediaUrl",
            populate: { path: "sender", select: "username" },
          });

        // deliver to recipient (all their sockets) and back to sender (other tabs)
        io.to(to).emit("message:new", { message: full, chatId });
        io.to(userId).emit("message:new", { message: full, chatId, tempId });

        cb?.({ ok: true, message: full, tempId });

        // tell sender it was delivered if recipient online
        if (isOnline(to)) {
          io.to(userId).emit("message:delivered", { messageId: msg._id, chatId });
        }
      } catch (err) {
        cb?.({ ok: false, error: err.message });
      }
    });

    // ---- DELIVERED ack from recipient ----
    socket.on("message:delivered", async ({ messageId, chatId, to }) => {
      await Message.findByIdAndUpdate(messageId, { status: "delivered" });
      io.to(to).emit("message:delivered", { messageId, chatId });
    });

    // ---- READ receipts ----
    socket.on("message:read", async ({ chatId, to }) => {
      await Message.updateMany(
        { chat: chatId, sender: to, status: { $ne: "read" } },
        { status: "read", $addToSet: { readBy: userId } }
      );
      // reset unread for this user
      const chat = await Chat.findById(chatId);
      if (chat) {
        chat.unread.set(userId.toString(), 0);
        await chat.save();
      }
      io.to(to).emit("message:read", { chatId, by: userId });
    });

    // ---- REACTIONS ----
    socket.on("message:react", async ({ messageId, emoji, to, chatId }) => {
      const msg = await Message.findById(messageId);
      if (!msg) return;
      const existing = msg.reactions.find((r) => r.user.toString() === userId);
      if (existing && existing.emoji === emoji) {
        msg.reactions = msg.reactions.filter((r) => r.user.toString() !== userId);
      } else if (existing) {
        existing.emoji = emoji;
      } else {
        msg.reactions.push({ user: userId, emoji });
      }
      await msg.save();
      const populated = await Message.findById(messageId).populate(
        "reactions.user",
        "username"
      );
      const data = { messageId, chatId, reactions: populated.reactions };
      io.to(to).emit("message:react", data);
      io.to(userId).emit("message:react", data);
    });

    // ---- PIN ----
    socket.on("message:pin", async ({ messageId, chatId, to, pin }) => {
      await Message.findByIdAndUpdate(messageId, { isPinned: pin });
      const data = { messageId, chatId, isPinned: pin };
      io.to(to).emit("message:pin", data);
      io.to(userId).emit("message:pin", data);
    });

    // ---- DELETE ----
    socket.on("message:delete", async ({ messageId, chatId, to, forEveryone }) => {
      if (forEveryone) {
        await Message.findByIdAndUpdate(messageId, {
          deletedForEveryone: true,
          content: "",
          mediaUrl: "",
        });
        const data = { messageId, chatId, forEveryone: true };
        io.to(to).emit("message:delete", data);
        io.to(userId).emit("message:delete", data);
      } else {
        await Message.findByIdAndUpdate(messageId, {
          $addToSet: { deletedFor: userId },
        });
        io.to(userId).emit("message:delete", { messageId, chatId, forEveryone: false });
      }
    });

    // ---- EDIT ----
    socket.on("message:edit", async ({ messageId, chatId, to, content }) => {
      await Message.findByIdAndUpdate(messageId, { content, editedAt: new Date() });
      const data = { messageId, chatId, content, editedAt: new Date() };
      io.to(to).emit("message:edit", data);
      io.to(userId).emit("message:edit", data);
    });

    // ============ WEBRTC CALLING ============
    socket.on("call:initiate", async ({ to, type, chatId, callerInfo }) => {
      const call = await Call.create({
        type,
        caller: userId,
        callee: to,
        chat: chatId,
        status: "ringing",
      });
      if (isOnline(to)) {
        io.to(to).emit("call:incoming", {
          callId: call._id,
          from: userId,
          type,
          chatId,
          callerInfo,
        });
      } else {
        await Call.findByIdAndUpdate(call._id, { status: "missed" });
        io.to(userId).emit("call:unavailable", { to });
      }
    });

    socket.on("call:accept", async ({ callId, to }) => {
      await Call.findByIdAndUpdate(callId, { status: "ongoing" });
      io.to(to).emit("call:accepted", { callId, by: userId });
    });

    socket.on("call:reject", async ({ callId, to }) => {
      await Call.findByIdAndUpdate(callId, { status: "rejected", endedAt: new Date() });
      io.to(to).emit("call:rejected", { callId });
    });

    socket.on("call:end", async ({ callId, to, duration }) => {
      await Call.findByIdAndUpdate(callId, {
        status: "ended",
        endedAt: new Date(),
        duration: duration || 0,
      });
      io.to(to).emit("call:ended", { callId });
    });

    // WebRTC signaling relay
    socket.on("webrtc:offer", ({ to, offer, callId }) => {
      io.to(to).emit("webrtc:offer", { from: userId, offer, callId });
    });
    socket.on("webrtc:answer", ({ to, answer, callId }) => {
      io.to(to).emit("webrtc:answer", { from: userId, answer, callId });
    });
    socket.on("webrtc:ice-candidate", ({ to, candidate, callId }) => {
      io.to(to).emit("webrtc:ice-candidate", { from: userId, candidate, callId });
    });

    // ---- AWAY status (5 min inactivity reported by client) ----
    socket.on("presence:away", () => {
      io.emit("presence:update", { userId, status: "away" });
    });
    socket.on("presence:active", () => {
      broadcastPresence(io, userId, true);
    });

    // ---- DISCONNECT ----
    socket.on("disconnect", async () => {
      removeSocket(userId, socket.id);
      if (!isOnline(userId)) {
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
        broadcastPresence(io, userId, false, lastSeen);
      }
    });
  });
};

function broadcastPresence(io, userId, online, lastSeen) {
  io.emit("presence:update", {
    userId,
    status: online ? "online" : "offline",
    lastSeen: lastSeen || new Date(),
  });
}

export { isOnline };
