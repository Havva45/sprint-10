import mongoose from "mongoose";
import { Event } from "../models/event-model.js";
import { todayStart } from "../utils/date.js";

// değiştirilemeyen alanlar (PATCH)
const KORUNAN_ALANLAR = ["_id", "createdAt", "updatedAt", "__v", "owner"];

// aynı 404 tek yerde
function notFound(res) {
  return res.status(404).json({ error: { message: "Event not found" } });
}

function forbidden(res) {
  return res
    .status(403)
    .json({ error: { message: "You are not allowed to modify this event" } });
}

// owner ObjectId, req.user.id metin: === yerine equals
function isOwner(event, userId) {
  return event.owner != null && event.owner.equals(userId);
}

// schema doğrulama ya da tür dönüşümü hatası -> 400
function isBadInput(err) {
  return err.name === "ValidationError" || err.name === "CastError";
}

// GET /events (?search=git & ?category=Atölye isteğe bağlı)
export async function getEvents(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (search) {
      // ( * ? gibi işaretler aramayı bozmasın
      const guvenli = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: guvenli, $options: "i" };
    }
    const events = await Event.find(filter).sort({ date: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

// GET /events/upcoming — bugün ve sonrası, en yakın önce
export async function getUpcomingEvents(req, res, next) {
  try {
    const events = await Event.find({ date: { $gte: todayStart() } }).sort({
      date: 1,
      time: 1,
    });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

// GET /events/:id
export async function getEventById(req, res, next) {
  try {
    // geçersiz biçim ("yok") CastError -> 500 olmasın, 404 dönsün
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);
    res.json(event);
  } catch (err) {
    next(err);
  }
}

// POST /events — doğrulamayı schema yapar, controller 400'e çevirir
export async function createEvent(req, res, next) {
  try {
    // önce body, SONRA owner: body'deki sahte owner ezilir
    const event = await Event.create({ ...(req.body ?? {}), owner: req.user.id });
    res.status(201).json(event);
  } catch (err) {
    if (isBadInput(err)) {
      return res.status(400).json({ error: { message: err.message } });
    }
    next(err);
  }
}

// PATCH /events/:id — sadece gönderilen alanlar değişir
// sıra: bul -> yoksa 404 -> sahibi değilse 403 -> güncelle
export async function updateEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const existing = await Event.findById(req.params.id);
    if (!existing) return notFound(res);
    if (!isOwner(existing, req.user.id)) return forbidden(res);

    const body = req.body ?? {};
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: { message: "Body is empty" } });
    }
    const korunan = Object.keys(body).filter((k) => KORUNAN_ALANLAR.includes(k));
    if (korunan.length > 0) {
      return res
        .status(400)
        .json({ error: { message: `${korunan.join(", ")} cannot be changed` } });
    }
    // filtrede owner da var: kontrol ile güncelleme arasında sahip değişemez
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      body,
      {
        returnDocument: "after", // güncellenmiş kaydı döndür
        runValidators: true, // schema kuralları burada da çalışsın
      }
    );
    if (!event) return notFound(res); // arada silinmişse
    res.json(event);
  } catch (err) {
    if (isBadInput(err)) {
      return res.status(400).json({ error: { message: err.message } });
    }
    next(err);
  }
}

// DELETE /events/:id — 204, gövde yok
export async function deleteEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res); // ikinci silme de buraya
    if (!isOwner(event, req.user.id)) return forbidden(res);
    await event.deleteOne();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
