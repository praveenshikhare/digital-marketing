const express = require("express");
const Product = require("../models/Product");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

router.get("/", requireLogin, async (req, res, next) => {
  try {
    const ids = Object.keys(req.session.cart || {});
    const products = await Product.find({ _id: { $in: ids }, isActive: true }).populate("vendor");
    const items = products.filter(p => p.vendor && p.vendor.status === "approved").map(product => ({
      product,
      quantity: Math.min(99, Math.max(1, Number(req.session.cart[product._id.toString()]) || 1)),
      subtotal: product.price * Math.min(99, Math.max(1, Number(req.session.cart[product._id.toString()]) || 1))
    }));
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    res.render("cart/index", { title: "Your cart", items, total });
  } catch (err) { next(err); }
});

router.post("/:id", requireLogin, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate("vendor");
    if (!product || !product.isActive || !product.vendor || product.vendor.status !== "approved") {
      req.session.error = "Product is unavailable.";
      return res.redirect("/products");
    }
    const quantity = Math.max(1, Math.min(99, Number.parseInt(req.body.quantity, 10) || 1));
    if (quantity > product.stock) {
      req.session.error = `Only ${product.stock} item(s) are currently in stock.`;
      return res.redirect(`/products/${product._id}`);
    }
    req.session.cart = req.session.cart || {};
    const key = product._id.toString();
    const nextQuantity = (Number(req.session.cart[key]) || 0) + quantity;
    if (nextQuantity > product.stock) {
      req.session.error = `Only ${product.stock} item(s) are currently in stock.`;
      return res.redirect(`/products/${product._id}`);
    }
    req.session.cart[key] = nextQuantity;
    req.session.success = "Added to cart.";
    res.redirect("/cart");
  } catch (err) { next(err); }
});

router.post("/remove/:id", requireLogin, (req, res) => {
  if (req.session.cart) delete req.session.cart[req.params.id];
  req.session.success = "Item removed from cart.";
  res.redirect("/cart");
});

module.exports = router;
