require("dotenv").config({ path: require("node:path").join(__dirname, "..", ".env") });
const connectDB = require("../config/db");
const Product = require("../models/Product");

// Load the same curated TechPro demo catalog that the storefront uses offline.
global.window = {};
require("../../catalog.js");
const products = window.techProCatalog.map((product) => ({
  sku: product.id,
  title: product.title,
  description: product.description,
  price: product.price,
  compareAtPrice: product.compareAtPrice,
  category: product.category,
  image: product.image,
  images: product.images,
  stock: product.stock,
  rating: product.rating,
  reviewCount: product.reviewCount,
  featured: product.featured,
  bestSeller: product.bestSeller,
  newest: product.newest,
  badge: product.badge,
  active: true,
}));

async function importProducts() {
  await connectDB();
  // The old shopease-* records were only sample fashion data; keep them in the
  // database but hide them from the active TechPro catalog.
  await Product.updateMany({ sku: /^shopease-/ }, { $set: { active: false } });
  const operations = products.map((product) => ({
    updateOne: { filter: { sku: product.sku }, update: { $set: product }, upsert: true },
  }));
  const result = await Product.bulkWrite(operations);
  console.log(`TechPro catalog ready: ${products.length} products (${result.upsertedCount} added, ${result.modifiedCount} updated).`);
  await Product.db.close();
}

importProducts().catch(async (error) => {
  console.error(`Product import failed: ${error.message}`);
  await Product.db.close().catch(() => {});
  process.exitCode = 1;
});
