require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../src/models/User");

async function main() {
  if (!process.env.ATLASDB_URL) throw new Error("ATLASDB_URL is missing.");
  const email = String(process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const name = process.env.ADMIN_NAME || "Marketplace Admin";
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env before running this script.");
  }
  await mongoose.connect(process.env.ATLASDB_URL);
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.findOneAndUpdate(
    { email },
    { name, email, passwordHash, role: "admin" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`Admin account ready: ${user.email}`);
  console.log("Log in using the ADMIN_EMAIL and ADMIN_PASSWORD from your .env file.");
  await mongoose.disconnect();
}
main().catch(err => { console.error(err); process.exit(1); });
