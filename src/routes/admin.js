const express = require("express");
const User = require("../models/User");
const VendorProfile = require("../models/VendorProfile");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireRole("admin"));

router.get("/", async (req, res, next) => {
  try {
    const [users, vendors, pendingVendors, products, orders] = await Promise.all([
      User.countDocuments(), VendorProfile.countDocuments(),
      VendorProfile.countDocuments({ status: "pending" }),
      Product.countDocuments(), Order.countDocuments()
    ]);
    const recentVendors = await VendorProfile.find().populate("user", "name email").sort({ createdAt: -1 }).limit(50);
    res.render("admin/index", {
      title: "Admin dashboard",
      stats: { users, vendors, pendingVendors, products, orders },
      vendors: recentVendors
    });
  } catch (err) { next(err); }
});

router.post("/vendors/:id/status", async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!["approved", "rejected", "pending"].includes(status)) {
      req.session.error = "Invalid vendor status.";
      return res.redirect("/admin");
    }
    const vendor = await VendorProfile.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!vendor) {
      req.session.error = "Vendor not found.";
      return res.redirect("/admin");
    }
    req.session.success = `Vendor ${status}.`;
    res.redirect("/admin");
  } catch (err) { next(err); }
});

router.get("/products", async (req, res, next) => {
  try {
    const products = await Product.find().populate("vendor").sort({ createdAt: -1 });
    res.render("admin/products", { title: "Manage products", products });
  } catch (err) { next(err); }
});

router.post("/products/:id/toggle", async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      product.isActive = !product.isActive;
      await product.save();
    }
    req.session.success = "Product visibility updated.";
    res.redirect("/admin/products");
  } catch (err) { next(err); }
});

module.exports = router;
