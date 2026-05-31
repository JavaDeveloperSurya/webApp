import mongoose from "mongoose";

const AVATAR_COLORS = [
  "#E57373", "#F06292", "#BA68C8", "#9575CD", "#7986CB",
  "#64B5F6", "#4FC3F7", "#4DD0E1", "#4DB6AC", "#81C784",
  "#AED581", "#FF8A65", "#A1887F", "#90A4AE", "#FFB74D",
];

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
      match: /^[a-zA-Z0-9_]+$/,
    },
    // lowercase copy for case-insensitive uniqueness/search
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    secretKey: { type: String, required: true }, // hashed
    avatar: { type: String, default: "" }, // Cloudinary URL (optional)
    avatarColor: {
      type: String,
      default: () => AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    },
    bio: { type: String, default: "", maxlength: 140 },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // per-chat mute settings: { chatId: muteUntilTimestamp | -1 (always) }
    mutedChats: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return {
    _id: this._id,
    username: this.username,
    avatar: this.avatar,
    avatarColor: this.avatarColor,
    bio: this.bio,
    isOnline: this.isOnline,
    lastSeen: this.lastSeen,
  };
};

export default mongoose.model("User", userSchema);
