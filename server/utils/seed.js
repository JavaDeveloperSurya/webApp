// Optional: create a couple of demo users. Run with: npm run seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

const run = async () => {
  await connectDB();
  const demo = [
    { username: "demo_alice", secretKey: "alice123" },
    { username: "demo_bob", secretKey: "bob123" },
  ];
  for (const d of demo) {
    const exists = await User.findOne({ usernameLower: d.username.toLowerCase() });
    if (exists) {
      console.log(`- ${d.username} already exists`);
      continue;
    }
    await User.create({
      username: d.username,
      usernameLower: d.username.toLowerCase(),
      secretKey: await bcrypt.hash(d.secretKey, 10),
      bio: "Demo account",
    });
    console.log(`✓ created ${d.username} (secret: ${d.secretKey})`);
  }
  process.exit(0);
};
run();
