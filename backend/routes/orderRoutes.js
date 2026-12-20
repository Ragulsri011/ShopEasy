const express = require("express");
const { body, param } = require("express-validator");
const orders = require("../controllers/orderController");
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();
router.use(protect);
router.post("/",
  body("shippingAddress.fullName").trim().isLength({ min: 2, max: 100 }).withMessage("Shipping name is required."),
  body("shippingAddress.phone").trim().matches(/^\+?[0-9() .-]{7,24}$/).withMessage("Enter a valid shipping phone number."),
  body("shippingAddress.line1").trim().isLength({ min: 3, max: 160 }).withMessage("Street address is required."),
  body("shippingAddress.city").trim().isLength({ min: 2, max: 80 }).withMessage("City is required."),
  body("shippingAddress.postalCode").trim().isLength({ min: 3, max: 20 }).withMessage("Postal code is required."),
  body("shippingAddress.country").trim().isLength({ min: 2, max: 80 }).withMessage("Country is required."),
  validateRequest, orders.createOrder);
router.get("/", orders.listOrders);
router.get("/:id", param("id").isMongoId().withMessage("Invalid order ID."), validateRequest, orders.getOrder);
router.patch("/:id/status", requireAdmin,
  param("id").isMongoId().withMessage("Invalid order ID."),
  body("status").isIn(["pending", "processing", "shipped", "delivered", "cancelled"]).withMessage("Invalid order status."),
  validateRequest, orders.updateOrderStatus);

module.exports = router;
