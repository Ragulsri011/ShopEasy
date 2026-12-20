const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { generateToken, authCookieOptions } = require("../utils/generateToken");
const { sendPasswordResetEmail, isMailerConfigured } = require("../utils/mailer");

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role });

function setLoginCookie(res, user, rememberMe) {
  const token = generateToken(user, rememberMe);
  res.cookie("token", token, authCookieOptions(rememberMe));
}

async function register(req, res) {
  const { name, email, phone, password } = req.body;
  if (bcrypt.truncates(password)) return res.status(400).json({ success: false, message: "Password must be 72 UTF-8 bytes or fewer." });
  const existing = await User.exists({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ success: false, message: "An account with this email already exists." });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email: email.toLowerCase(), phone, password: passwordHash });
  setLoginCookie(res, user, false);
  res.status(201).json({ success: true, message: "Account created successfully.", user: publicUser(user) });
}

async function login(req, res) {
  const { email, password, rememberMe = false } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: "Email or password is incorrect." });
  }
  setLoginCookie(res, user, rememberMe === true);
  res.json({ success: true, message: "Signed in successfully.", user: publicUser(user) });
}

function logout(_req, res) {
  res.clearCookie("token", authCookieOptions(false));
  res.json({ success: true, message: "Signed out successfully." });
}

function me(req, res) {
  res.json({ success: true, user: publicUser(req.user) });
}

async function forgotPassword(req, res) {
  if (!process.env.PASSWORD_RESET_URL || !isMailerConfigured()) {
    return res.status(503).json({ success: false, message: "Password reset is not available on this server yet." });
  }
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetTokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    const resetUrl = new URL(process.env.PASSWORD_RESET_URL);
    resetUrl.hash = new URLSearchParams({ email: user.email, token: rawToken }).toString();
    try {
      await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl: resetUrl.toString() });
    } catch (error) {
      console.error("Password reset email could not be sent:", error.message);
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      await user.save();
    }
  }
  res.json({ success: true, message: "If an account exists for that email, a reset link has been sent." });
}

async function resetPassword(req, res) {
  const tokenHash = crypto.createHash("sha256").update(req.body.token).digest("hex");
  const user = await User.findOne({
    email: req.body.email.toLowerCase(),
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordResetTokenHash +passwordResetExpiresAt");
  if (!user) return res.status(400).json({ success: false, message: "This password reset link is invalid or has expired." });
  if (bcrypt.truncates(req.body.password)) return res.status(400).json({ success: false, message: "Password must be 72 UTF-8 bytes or fewer." });
  user.password = await bcrypt.hash(req.body.password, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  res.clearCookie("token", authCookieOptions(false));
  res.json({ success: true, message: "Password reset successfully. Please sign in again." });
}

module.exports = { register, login, logout, me, forgotPassword, resetPassword };
