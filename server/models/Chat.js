import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    isGroup: { type: Boolean, default: false },
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    // unread counts per user: { userId: count }
    unread: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

chatSchema.index({ members: 1 });

export default mongoose.model("Chat", chatSchema);
