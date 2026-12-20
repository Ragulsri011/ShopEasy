const express = require("express");
const { body, param } = require("express-validator");
const products = require("../controllers/productController");
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();
const productFields = [
  body("title").trim().isLength({ min: 2, max: 180 }).withMessage("Product title is required."),
  body("description").optional().isString().isLength({ max: 3000 }),
  body("price").isFloat({ min: 0 }).withMessage("Price must be zero or greater."),
  body("compareAtPrice").optional().isFloat({ min: 0 }),
  body("category").trim().isLength({ min: 1, max: 80 }).withMessage("Category is required."),
  body("image").optional({ checkFalsy: true }).isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Image must be an HTTP or HTTPS URL."),
  body("images").optional().isArray({ max: 8 }).withMessage("Use no more than 8 product images."),
  body("images.*").optional().isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Product images must be HTTP or HTTPS URLs."),
  body("stock").optional().isInt({ min: 0 }).withMessage("Stock must be a non-negative whole number."),
  body("sku").optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
  body("rating").optional().isFloat({ min: 0, max: 5 }),
  body("reviewCount").optional().isInt({ min: 0 }),
  body("featured").optional().isBoolean(),
  body("bestSeller").optional().isBoolean(),
  body("newest").optional().isBoolean(),
  body("badge").optional().isString().isLength({ max: 40 }),
  body("active").optional().isBoolean(),
];

router.get("/", products.listProducts);
router.get("/:id", param("id").isMongoId().withMessage("Invalid product ID."), validateRequest, products.getProduct);
router.post("/", protect, requireAdmin, productFields, validateRequest, products.createProduct);
router.put("/:id", protect, requireAdmin, param("id").isMongoId().withMessage("Invalid product ID."), productFields, validateRequest, products.updateProduct);
router.delete("/:id", protect, requireAdmin, param("id").isMongoId().withMessage("Invalid product ID."), validateRequest, products.deleteProduct);

module.exports = router;
