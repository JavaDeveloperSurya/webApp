import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    emoji: String,
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["text", "image", "video", "audio", "file", "gif"],
      default: "text",
    },
    content: { type: String, default: "" }, // text body or caption
    mediaUrl: { type: String, default: "" },
    mediaMeta: {
      name: String,
      size: Number,
      mimeType: String,
      duration: Number, // for audio/video
      width: Number,
      height: Number,
    },
    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    reactions: [reactionSchema],
    // status lifecycle: sent -> delivered -> read
    status: { type: String, enum: ["sent", "delivered", "read"], default: "sent" },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isPinned: { type: Boolean, default: false },
    editedAt: { type: Date },
    deletedForEveryone: { type: Boolean, default: false },
    deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

messageSchema.index({ chat: 1, createdAt: -1 });

export default mongoose.model("Message", messageSchema);
