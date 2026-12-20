const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { body } = require("express-validator");
const auth = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: "draft-8", legacyHeaders: false, message: { success: false, message: "Too many attempts. Please try again later." } });
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-8", legacyHeaders: false, message: { success: false, message: "Too many reset requests. Please try again later." } });

router.post("/register", authLimiter,
  body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Enter your full name."),
  body("email").trim().isEmail().withMessage("Enter a valid email address.").normalizeEmail(),
  body("phone").trim().matches(/^\+?[0-9() .-]{7,24}$/).withMessage("Enter a valid phone number."),
  body("password").isString().isLength({ min: 8, max: 128 }).withMessage("Password must be at least 8 characters."),
  body("confirmPassword").custom((value, { req }) => value === req.body.password).withMessage("Passwords do not match."),
  validateRequest, auth.register);

router.post("/login", authLimiter,
  body("email").trim().isEmail().withMessage("Enter a valid email address.").normalizeEmail(),
  body("password").isString().notEmpty().withMessage("Enter your password."),
  body("rememberMe").optional().isBoolean().withMessage("Remember me must be true or false."),
  validateRequest, auth.login);

router.post("/logout", auth.logout);
router.post("/forgot-password", resetLimiter,
  body("email").trim().isEmail().withMessage("Enter a valid email address.").normalizeEmail(),
  validateRequest, auth.forgotPassword);
router.post("/reset-password", resetLimiter,
  body("email").trim().isEmail().withMessage("Enter a valid email address.").normalizeEmail(),
  body("token").isHexadecimal().isLength({ min: 64, max: 64 }).withMessage("Invalid password reset token."),
  body("password").isString().isLength({ min: 8, max: 128 }).withMessage("Password must be at least 8 characters."),
  body("confirmPassword").custom((value, { req }) => value === req.body.password).withMessage("Passwords do not match."),
  validateRequest, auth.resetPassword);
router.get("/me", protect, auth.me);

module.exports = router;
