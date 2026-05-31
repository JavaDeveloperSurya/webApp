import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../middleware/auth.js";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { username, secretKey } = req.body;
    if (!username || !secretKey)
      return res.status(400).json({ message: "Username and secret key are required" });

    if (!USERNAME_RE.test(username))
      return res.status(400).json({
        message: "Username must be 3-20 chars, letters/numbers/underscore only",
      });

    if (secretKey.length < 4)
      return res.status(400).json({ message: "Secret key must be at least 4 characters" });

    const existing = await User.findOne({ usernameLower: username.toLowerCase() });
    if (existing) return res.status(409).json({ message: "Username already taken" });

    const hashed = await bcrypt.hash(secretKey, 10);
    const user = await User.create({
      username,
      usernameLower: username.toLowerCase(),
      secretKey: hashed,
    });

    const token = generateToken(user._id);
    res.status(201).json({ token, user: user.toPublic() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { username, secretKey } = req.body;
    if (!username || !secretKey)
      return res.status(400).json({ message: "Username and secret key are required" });

    const user = await User.findOne({ usernameLower: username.toLowerCase() });
    if (!user) return res.status(401).json({ message: "Invalid username or secret key" });

    const match = await bcrypt.compare(secretKey, user.secretKey);
    if (!match) return res.status(401).json({ message: "Invalid username or secret key" });

    const token = generateToken(user._id);
    res.json({ token, user: user.toPublic() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.json({ user: req.user.toPublic() });
};

// POST /api/auth/check-username  { username }
export const checkUsername = async (req, res) => {
  const { username } = req.body;
  if (!USERNAME_RE.test(username || ""))
    return res.json({ available: false, reason: "invalid" });
  const existing = await User.findOne({ usernameLower: username.toLowerCase() });
  res.json({ available: !existing });
};
