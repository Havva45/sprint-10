import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique: aynı e-posta iki kez olmasın; lowercase+trim: "Ayse@X.com " = "ayse@x.com"
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // düz parola asla yazılmaz, sadece bcrypt hash'i
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      // res.json sırasında hash ve __v hiçbir yanıta sızmasın
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model("User", userSchema);
