import multer from "multer";

const storage = multer.memoryStorage();

// Generous top limit (100MB for videos); fine-grained limits enforced in controller
export const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
});

export const SIZE_LIMITS = {
  image: 10 * 1024 * 1024,
  gif: 10 * 1024 * 1024,
  video: 100 * 1024 * 1024,
  audio: 25 * 1024 * 1024,
  file: 50 * 1024 * 1024,
};
