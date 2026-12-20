const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");

async function createOrder(req, res) {
  const session = await mongoose.startSession();
  let createdOrder;
  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user.id }).populate("items.product", "title price image active").session(session);
      if (!cart?.items.length) {
        const error = new Error("Your cart is empty."); error.statusCode = 400; throw error;
      }
      const items = [];
      for (const entry of cart.items) {
        const product = entry.product;
        if (!product || !product.active) {
          const error = new Error("A product in your cart is no longer available."); error.statusCode = 409; throw error;
        }
        const updated = await Product.updateOne(
          { _id: product.id, active: true, stock: { $gte: entry.quantity } },
          { $inc: { stock: -entry.quantity } }, { session }
        );
        if (!updated.modifiedCount) {
          const error = new Error(`${product.title} does not have enough stock.`); error.statusCode = 409; throw error;
        }
        items.push({ product: product.id, title: product.title, image: product.image, unitPrice: product.price, quantity: entry.quantity });
      }
      const subtotal = Number(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2));
      const shipping = subtotal > 0 && subtotal < 75 ? 7.95 : 0;
      const total = Number((subtotal + shipping).toFixed(2));
      [createdOrder] = await Order.create([{
        user: req.user.id,
        items,
        shipping,
        total,
        shippingAddress: req.body.shippingAddress,
      }], { session });
      cart.items = [];
      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }
  res.status(201).json({ success: true, order: createdOrder });
}

async function listOrders(req, res) {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, orders });
}

async function getOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id }).lean();
  if (!order) return res.status(404).json({ success: false, message: "Order not found." });
  res.json({ success: true, order });
}

async function updateOrderStatus(req, res) {
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!order) return res.status(404).json({ success: false, message: "Order not found." });
  res.json({ success: true, order });
}

module.exports = { createOrder, listOrders, getOrder, updateOrderStatus };
