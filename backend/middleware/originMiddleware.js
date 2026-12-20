function originGuard(req, res, next) {
  const origin = req.get("origin");
  if (!origin) return next();
  const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5000")
    .split(",").map((value) => value.trim()).filter(Boolean);
  if (allowedOrigins.includes(origin)) return next();
  return res.status(403).json({ success: false, message: "This website is not allowed to use the API." });
}

module.exports = originGuard;
