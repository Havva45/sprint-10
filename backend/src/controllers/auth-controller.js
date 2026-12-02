import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/user-model.js";

function sendError(res, status, message) {
  return res.status(status).json({ error: { message } });
}

// POST /auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password) {
      return sendError(res, 400, "name, email and password are required");
    }
    if (typeof password !== "string" || password.length < 6) {
      return sendError(res, 400, "Password must be at least 6 characters");
    }
    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return sendError(res, 409, "Email is already registered");
    }
    const passwordHash = await bcrypt.hash(password, 10); // await: yoksa Promise yazılır
    const user = await User.create({ name, email: normalizedEmail, passwordHash });
    res.status(201).json(user); // toJSON passwordHash'i siler
  } catch (err) {
    // aynı anda iki istek gelirse unique index yakalar
    if (err.code === 11000) return sendError(res, 409, "Email is already registered");
    if (err.name === "ValidationError") return sendError(res, 400, err.message);
    next(err);
  }
}

// POST /auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return sendError(res, 400, "email and password are required");
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    // kullanıcı yok ve parola yanlış: aynı kod, aynı mesaj
    const ok = user && (await bcrypt.compare(String(password), user.passwordHash));
    if (!ok) {
      return sendError(res, 401, "Invalid email or password");
    }
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me (auth middleware'inden sonra)
export async function me(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.user.id)) {
      return sendError(res, 401, "Invalid token");
    }
    const user = await User.findById(req.user.id);
    if (!user) return sendError(res, 401, "User no longer exists");
    res.json(user);
  } catch (err) {
    next(err);
  }
}
