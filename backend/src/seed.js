import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

try {
  await connectDatabase();
  // önce sil: her çalıştırmada aynı sonuç, unique e-posta hatası yok
  await Event.deleteMany({});
  await User.deleteMany({});

  // seed kullanıcısının parolasını bilmek gerekmiyor: rastgele, ama hash'li
  const randomPassword = crypto.randomBytes(24).toString("hex");
  const seedUser = await User.create({
    name: "Seed Kullanıcısı",
    email: "seed@kampus.local",
    passwordHash: await bcrypt.hash(randomPassword, 10),
  });

  const created = await Event.insertMany(
    seedEvents.map((e) => ({ ...e, owner: seedUser._id }))
  );
  console.log(`1 kullanıcı ve ${created.length} etkinlik eklendi`);
} catch (err) {
  console.error(`Seed başarısız: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
