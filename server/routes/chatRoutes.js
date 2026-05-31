import express from "express";
import { accessChat, getChats, getChatMedia } from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/", protect, accessChat);
router.get("/", protect, getChats);
router.get("/:chatId/media", protect, getChatMedia);

export default router;
