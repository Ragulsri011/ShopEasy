const Cart = require("../models/Cart");
const Product = require("../models/Product");

async function cartPayload(userId) {
  const cart = await Cart.findOne({ user: userId }).populate("items.product", "title description price compareAtPrice category image images stock rating reviewCount featured bestSeller newest badge active");
  const items = (cart?.items || []).filter((item) => item.product).map((item) => ({
    id: item.id,
    product: item.product,
    quantity: item.quantity,
    lineTotal: Number((item.product.price * item.quantity).toFixed(2)),
  }));
  return { items, total: Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)) };
}

async function getCart(req, res) {
  res.json({ success: true, cart: await cartPayload(req.user.id) });
}

async function addToCart(req, res) {
  const product = await Product.findOne({ _id: req.body.productId, active: true });
  if (!product) return res.status(404).json({ success: false, message: "Product not found." });
  if (product.stock < 1) return res.status(409).json({ success: false, message: "This product is out of stock." });
  const quantity = req.body.quantity || 1;
  const cart = await Cart.findOneAndUpdate({ user: req.user.id }, { $setOnInsert: { user: req.user.id } }, { upsert: true, new: true });
  const item = cart.items.find((entry) => entry.product.equals(product.id));
  const nextQuantity = (item?.quantity || 0) + quantity;
  if (nextQuantity > 99 || nextQuantity > product.stock) {
    return res.status(409).json({ success: false, message: `Only ${product.stock} unit(s) are available.` });
  }
  if (item) item.quantity = nextQuantity;
  else cart.items.push({ product: product.id, quantity });
  await cart.save();
  res.status(201).json({ success: true, cart: await cartPayload(req.user.id) });
}

async function updateCartItem(req, res) {
  const quantity = req.body.quantity;
  const cart = await Cart.findOne({ user: req.user.id });
  const item = cart?.items.id(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "Cart item not found." });
  const product = await Product.findOne({ _id: item.product, active: true });
  if (!product) return res.status(404).json({ success: false, message: "Product is no longer available." });
  if (quantity > product.stock) return res.status(409).json({ success: false, message: `Only ${product.stock} unit(s) are available.` });
  item.quantity = quantity;
  await cart.save();
  res.json({ success: true, cart: await cartPayload(req.user.id) });
}

async function removeCartItem(req, res) {
  const cart = await Cart.findOne({ user: req.user.id });
  const item = cart?.items.id(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: "Cart item not found." });
  item.deleteOne();
  await cart.save();
  res.json({ success: true, cart: await cartPayload(req.user.id) });
}

module.exports = { getCart, addToCart, updateCartItem, removeCartItem };
