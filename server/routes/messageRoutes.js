import express from "express";
import {
  getMessages,
  uploadMedia,
  searchMessages,
  globalSearch,
} from "../controllers/messageController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

router.post("/media", protect, upload.single("file"), uploadMedia);
router.get("/search/global", protect, globalSearch);
router.get("/:chatId/search", protect, searchMessages);
router.get("/:chatId", protect, getMessages);

export default router;
