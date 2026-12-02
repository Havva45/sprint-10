import jwt from "jsonwebtoken";

function unauthorized(res, message) {
  return res.status(401).json({ error: { message } });
}

// Korumalı rotalardan önce çalışır: "Authorization: Bearer <token>"
export function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(res, "Authentication required");
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    // decode değil verify: imza, secret ve süre kontrol edilir
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.sub) return unauthorized(res, "Invalid token");
    req.user = { id: String(payload.sub) };
    next();
  } catch {
    // bozuk, sahte (başka secret) ya da süresi dolmuş
    return unauthorized(res, "Invalid or expired token");
  }
}
