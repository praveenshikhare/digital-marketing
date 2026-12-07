const express = require("express");
const Product = require("../models/Product");
const Order = require("../models/Order");
const VendorProfile = require("../models/VendorProfile");
const { requireLogin, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", requireLogin, async (req, res, next) => {
  try {
    let orders;
    if (req.user.role === "vendor") {
      const vendor = await VendorProfile.findOne({ user: req.user._id });
      orders = vendor ? await Order.find({ "items.vendor": vendor._id }).populate("customer", "name email").sort({ createdAt: -1 }) : [];
    } else if (req.user.role === "admin") {
      orders = await Order.find().populate("customer", "name email").sort({ createdAt: -1 });
    } else {
      orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 });
    }
    res.render("orders/index", { title: "Orders", orders });
  } catch (err) { next(err); }
});

router.post("/", requireLogin, async (req, res, next) => {
  try {
    const cart = req.session.cart || {};
    const ids = Object.keys(cart);
    if (!ids.length) {
      req.session.error = "Your cart is empty.";
      return res.redirect("/cart");
    }
    const products = await Product.find({ _id: { $in: ids }, isActive: true }).populate("vendor");
    if (products.length !== ids.length || products.some(p => !p.vendor || p.vendor.status !== "approved")) {
      req.session.error = "One or more cart products are unavailable. Please review your cart.";
      return res.redirect("/cart");
    }
    const items = [];
    let total = 0;
    for (const p of products) {
      const quantity = Number(cart[p._id.toString()]);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > p.stock) {
        req.session.error = `Stock changed for ${p.name}. Please update your cart.`;
        return res.redirect("/cart");
      }
      items.push({ product: p._id, name: p.name, price: p.price, quantity, vendor: p.vendor._id });
      total += p.price * quantity;
    }
    const { paymentMethod, deliveryAddress } = req.body;
    if (!["cash_on_delivery", "pay_at_shop"].includes(paymentMethod) || !String(deliveryAddress || "").trim()) {
      req.session.error = "Choose a payment method and enter a delivery/pickup address.";
      return res.redirect("/cart");
    }
    // Re-check and decrement stock before saving. For a production system, use a MongoDB transaction.
    for (const item of items) {
      const result = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (result.modifiedCount !== 1) {
        req.session.error = "Stock changed while placing your order. Please try again.";
        return res.redirect("/cart");
      }
    }
    await Order.create({
      customer: req.user._id, items, total, paymentMethod,
      deliveryAddress: String(deliveryAddress).trim()
    });
    req.session.cart = {};
    req.session.success = "Your order has been placed.";
    res.redirect("/orders");
  } catch (err) { next(err); }
});

router.post("/:id/status", requireRole("vendor", "admin"), async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!["Confirmed", "Delivered", "Cancelled"].includes(status)) {
      req.session.error = "Invalid order status.";
      return res.redirect("/orders");
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).render("error", { title: "Not found", message: "Order not found." });
    if (req.user.role === "vendor") {
      const vendor = await VendorProfile.findOne({ user: req.user._id });
      if (!vendor || !order.items.some(i => i.vendor.toString() === vendor._id.toString())) {
        return res.status(403).render("error", { title: "Access denied", message: "This order does not belong to your shop." });
      }
    }
    order.status = status;
    await order.save();
    req.session.success = "Order status updated.";
    res.redirect("/orders");
  } catch (err) { next(err); }
});

module.exports = router;
