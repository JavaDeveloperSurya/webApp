import Message from "../models/Message.js";
import Chat from "../models/Chat.js";
import { uploadBuffer, isCloudinaryConfigured } from "../config/cloudinary.js";
import { SIZE_LIMITS } from "../middleware/upload.js";

// GET /api/messages/:chatId?before=<ISO>&limit=30  (infinite scroll, newest-first then reversed)
export const getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 30, 100);
    const before = req.query.before ? new Date(req.query.before) : null;

    const query = {
      chat: chatId,
      deletedFor: { $ne: req.user._id },
    };
    if (before) query.createdAt = { $lt: before };

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("sender", "username avatar avatarColor")
      .populate({
        path: "replyTo",
        select: "content type sender mediaUrl",
        populate: { path: "sender", select: "username" },
      })
      .populate("reactions.user", "username");

    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/messages/media  (multipart) -> upload media, returns url + meta
export const uploadMedia = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    if (!isCloudinaryConfigured())
      return res.status(500).json({ message: "Cloudinary not configured on server" });

    const { chatId, type = "file" } = req.body;
    const size = req.file.size;
    const limit = SIZE_LIMITS[type] || SIZE_LIMITS.file;
    if (size > limit)
      return res.status(413).json({
        message: `File too large. Max ${(limit / 1024 / 1024).toFixed(0)}MB for ${type}.`,
      });

    let resource_type = "auto";
    let folder = `chat-media/${chatId}/files`;
    if (type === "image" || type === "gif") {
      resource_type = "image";
      folder = `chat-media/${chatId}/images`;
    } else if (type === "video") {
      resource_type = "video";
      folder = `chat-media/${chatId}/videos`;
    } else if (type === "audio") {
      resource_type = "video"; // Cloudinary handles audio under "video"
      folder = `voice-messages/${chatId}`;
    } else {
      resource_type = "raw";
    }

    const result = await uploadBuffer(req.file.buffer, { folder, resource_type });

    res.json({
      mediaUrl: result.secure_url,
      mediaMeta: {
        name: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        duration: result.duration,
        width: result.width,
        height: result.height,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/messages/:chatId/search?q=...
export const searchMessages = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.json([]);
    const messages = await Message.find({
      chat: req.params.chatId,
      type: "text",
      content: { $regex: q, $options: "i" },
      deletedForEveryone: false,
      deletedFor: { $ne: req.user._id },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("sender", "username");
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/messages/search/global?q=...  -> search across all user's chats
export const globalSearch = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.json([]);
    const chats = await Chat.find({ members: req.user._id }).select("_id");
    const chatIds = chats.map((c) => c._id);
    const messages = await Message.find({
      chat: { $in: chatIds },
      type: "text",
      content: { $regex: q, $options: "i" },
      deletedForEveryone: false,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("sender", "username avatar avatarColor")
      .populate("chat");
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
