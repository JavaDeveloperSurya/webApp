import Chat from "../models/Chat.js";
import Message from "../models/Message.js";

// POST /api/chats  { userId }  -> create or get 1-1 chat
export const accessChat = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: "userId is required" });

    let chat = await Chat.findOne({
      isGroup: false,
      members: { $all: [req.user._id, userId], $size: 2 },
    })
      .populate("members", "username avatar avatarColor bio isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      });

    if (!chat) {
      chat = await Chat.create({ members: [req.user._id, userId] });
      chat = await chat.populate(
        "members",
        "username avatar avatarColor bio isOnline lastSeen"
      );
    }
    res.json(serializeChat(chat, req.user._id));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/chats  -> all chats for user, sorted by recent
export const getChats = async (req, res) => {
  try {
    const chats = await Chat.find({ members: req.user._id })
      .populate("members", "username avatar avatarColor bio isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      })
      .sort({ updatedAt: -1 });
    res.json(chats.map((c) => serializeChat(c, req.user._id)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/chats/:chatId/media  -> all media in a chat (gallery)
export const getChatMedia = async (req, res) => {
  try {
    const media = await Message.find({
      chat: req.params.chatId,
      type: { $in: ["image", "video", "gif"] },
      deletedForEveryone: false,
    })
      .sort({ createdAt: -1 })
      .select("type mediaUrl mediaMeta createdAt");
    res.json(media);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

function serializeChat(chat, currentUserId) {
  const obj = chat.toObject ? chat.toObject() : chat;
  const unread = chat.unread?.get
    ? chat.unread.get(currentUserId.toString()) || 0
    : (obj.unread && obj.unread[currentUserId.toString()]) || 0;
  return { ...obj, unread, unreadMap: undefined };
}
