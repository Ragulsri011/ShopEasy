const express = require("express");
const { body, param } = require("express-validator");
const cart = require("../controllers/cartController");
const { protect } = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();
router.use(protect);
router.get("/", cart.getCart);
router.post("/",
  body("productId").isMongoId().withMessage("Select a valid product."),
  body("quantity").optional().isInt({ min: 1, max: 99 }).withMessage("Quantity must be between 1 and 99."),
  validateRequest, cart.addToCart);
router.put("/:id",
  param("id").isMongoId().withMessage("Invalid cart item ID."),
  body("quantity").isInt({ min: 1, max: 99 }).withMessage("Quantity must be between 1 and 99."),
  validateRequest, cart.updateCartItem);
router.delete("/:id", param("id").isMongoId().withMessage("Invalid cart item ID."), validateRequest, cart.removeCartItem);

module.exports = router;
