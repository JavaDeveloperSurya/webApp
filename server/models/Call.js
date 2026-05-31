import mongoose from "mongoose";

const callSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["video", "audio"], required: true },
    caller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    callee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat" },
    status: {
      type: String,
      enum: ["ringing", "ongoing", "ended", "missed", "rejected"],
      default: "ringing",
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    duration: { type: Number, default: 0 }, // seconds
  },
  { timestamps: true }
);

export default mongoose.model("Call", callSchema);
