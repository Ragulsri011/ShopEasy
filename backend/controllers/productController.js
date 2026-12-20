const Product = require("../models/Product");

async function listProducts(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const filter = { active: true };
  if (req.query.category) filter.category = req.query.category.trim();
  if (req.query.q) {
    const query = req.query.q.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: query, $options: "i" } },
      { description: { $regex: query, $options: "i" } },
      { category: { $regex: query, $options: "i" } },
    ];
  }
  const [products, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

async function getProduct(req, res) {
  const product = await Product.findOne({ _id: req.params.id, active: true }).lean();
  if (!product) return res.status(404).json({ success: false, message: "Product not found." });
  res.json({ success: true, product });
}

async function createProduct(req, res) {
  const product = await Product.create(req.body);
  res.status(201).json({ success: true, product });
}

async function updateProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ success: false, message: "Product not found." });
  res.json({ success: true, product });
}

async function deleteProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
  if (!product) return res.status(404).json({ success: false, message: "Product not found." });
  res.json({ success: true, message: "Product removed from the catalog." });
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
