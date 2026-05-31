import User from "../models/User.js";
import { uploadBuffer, isCloudinaryConfigured } from "../config/cloudinary.js";

// GET /api/users/search?q=...
export const searchUsers = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.json([]);
    const users = await User.find({
      usernameLower: { $regex: q.toLowerCase(), $options: "i" },
      _id: { $ne: req.user._id },
    })
      .limit(20)
      .select("username avatar avatarColor bio isOnline lastSeen");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/:id
export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      "username avatar avatarColor bio isOnline lastSeen"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/users/me  { bio }
export const updateProfile = async (req, res) => {
  try {
    const { bio } = req.body;
    if (bio !== undefined) req.user.bio = bio.slice(0, 140);
    await req.user.save();
    res.json(req.user.toPublic());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/users/me/avatar  (multipart: file)
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    if (!isCloudinaryConfigured())
      return res.status(500).json({ message: "Cloudinary not configured on server" });

    const result = await uploadBuffer(req.file.buffer, {
      folder: `avatars/${req.user._id}`,
      resource_type: "image",
      transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
    });
    req.user.avatar = result.secure_url;
    await req.user.save();
    res.json(req.user.toPublic());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/users/block/:id  toggle
export const toggleBlock = async (req, res) => {
  try {
    const targetId = req.params.id;
    const idx = req.user.blockedUsers.findIndex((u) => u.toString() === targetId);
    if (idx >= 0) req.user.blockedUsers.splice(idx, 1);
    else req.user.blockedUsers.push(targetId);
    await req.user.save();
    res.json({ blockedUsers: req.user.blockedUsers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/users/mute/:chatId  { duration }  duration in ms, -1 = always, 0 = unmute
export const muteChat = async (req, res) => {
  try {
    const { duration } = req.body; // ms from now, or -1, or 0
    const chatId = req.params.chatId;
    if (duration === 0) {
      req.user.mutedChats.delete(chatId);
    } else if (duration === -1) {
      req.user.mutedChats.set(chatId, -1);
    } else {
      req.user.mutedChats.set(chatId, Date.now() + duration);
    }
    await req.user.save();
    res.json({ mutedChats: Object.fromEntries(req.user.mutedChats) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
