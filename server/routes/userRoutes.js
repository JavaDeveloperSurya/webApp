import express from "express";
import {
  searchUsers,
  getUser,
  updateProfile,
  uploadAvatar,
  toggleBlock,
  muteChat,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

router.get("/search", protect, searchUsers);
router.put("/me", protect, updateProfile);
router.post("/me/avatar", protect, upload.single("file"), uploadAvatar);
router.post("/block/:id", protect, toggleBlock);
router.put("/mute/:chatId", protect, muteChat);
router.get("/:id", protect, getUser);

export default router;
