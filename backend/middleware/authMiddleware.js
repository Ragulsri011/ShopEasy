const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function protect(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ success: false, message: "Please sign in to continue." });
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "shopease-api",
      audience: "shopease-web",
    });
    const user = await User.findById(payload.sub).select("name email phone role");
    if (!user) return res.status(401).json({ success: false, message: "Your session is no longer valid." });
    req.user = user;
    next();
  } catch (error) {
    next(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError"
      ? Object.assign(new Error("Your session has expired. Please sign in again."), { statusCode: 401 })
      : error);
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Administrator access is required." });
  }
  next();
}

module.exports = { protect, requireAdmin };
