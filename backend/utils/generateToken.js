const jwt = require("jsonwebtoken");

function generateToken(user, rememberMe = false) {
  const expiresIn = rememberMe
    ? process.env.JWT_REMEMBER_EXPIRES_IN || "7d"
    : process.env.JWT_EXPIRES_IN || "8h";
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn, issuer: "shopease-api", audience: "shopease-web" }
  );
}

function authCookieOptions(rememberMe = false) {
  const options = {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
    sameSite: process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === "production" ? "none" : "lax"),
    path: "/",
  };
  if (rememberMe) options.maxAge = 7 * 24 * 60 * 60 * 1000;
  return options;
}

module.exports = { generateToken, authCookieOptions };
