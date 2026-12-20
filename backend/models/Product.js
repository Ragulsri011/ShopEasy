const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: "", maxlength: 3000 },
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, min: 0 },
  category: { type: String, required: true, trim: true, index: true },
  image: { type: String, default: "" },
  images: { type: [String], default: [] },
  stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  sku: { type: String, trim: true, sparse: true, unique: true },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  featured: { type: Boolean, default: false },
  bestSeller: { type: Boolean, default: false },
  newest: { type: Boolean, default: false },
  badge: { type: String, default: "", maxlength: 40 },
  active: { type: Boolean, default: true, index: true },
}, { timestamps: true });

productSchema.index({ title: "text", description: "text", category: "text" });
module.exports = mongoose.model("Product", productSchema);
