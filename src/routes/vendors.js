const express = require("express");
const Product = require("../models/Product");
const VendorProfile = require("../models/VendorProfile");
const { requireRole } = require("../middleware/auth");

const router = express.Router();
const categories = ["Grocery", "Bakery", "Clothing", "Stationery", "Hardware", "Food", "Home-made", "Other"];

async function getVendor(userId) {
  return VendorProfile.findOne({ user: userId });
}

router.get("/", requireRole("vendor"), async (req, res, next) => {
  try {
    const vendor = await getVendor(req.user._id);
    if (!vendor) return res.render("vendors/status", { title: "Vendor application", vendor: null });
    const products = await Product.find({ vendor: vendor._id }).sort({ createdAt: -1 });
    res.render("vendors/dashboard", { title: "Vendor dashboard", vendor, products, categories });
  } catch (err) { next(err); }
});

router.get("/products/new", requireRole("vendor"), async (req, res, next) => {
  try {
    const vendor = await getVendor(req.user._id);
    if (!vendor || vendor.status !== "approved") {
      req.session.error = "Your shop must be approved before you can add products.";
      return res.redirect("/vendor");
    }
    res.render("vendors/product-form", { title: "Add product", product: null, categories });
  } catch (err) { next(err); }
});

router.post("/products", requireRole("vendor"), async (req, res, next) => {
  try {
    const vendor = await getVendor(req.user._id);
    if (!vendor || vendor.status !== "approved") {
      req.session.error = "Your shop must be approved before you can add products.";
      return res.redirect("/vendor");
    }
    const { name, description, price, category, stock, imageUrl } = req.body;
    if (!name || !category || price === "" || Number(price) < 0 || !Number.isFinite(Number(price))) {
      req.session.error = "Enter a product name, category and valid price.";
      return res.redirect("/vendor/products/new");
    }
    await Product.create({
      vendor: vendor._id, name, description,
      price: Number(price), category,
      stock: Math.max(0, Number.parseInt(stock, 10) || 0),
      imageUrl: String(imageUrl || "").trim()
    });
    req.session.success = "Product added.";
    res.redirect("/vendor");
  } catch (err) { next(err); }
});

router.get("/products/:id/edit", requireRole("vendor"), async (req, res, next) => {
  try {
    const vendor = await getVendor(req.user._id);
    const product = await Product.findOne({ _id: req.params.id, vendor: vendor?._id });
    if (!product) return res.status(404).render("error", { title: "Not found", message: "Product not found." });
    res.render("vendors/product-form", { title: "Edit product", product, categories });
  } catch (err) { next(err); }
});

router.put("/products/:id", requireRole("vendor"), async (req, res, next) => {
  try {
    const vendor = await getVendor(req.user._id);
    const { name, description, price, category, stock, imageUrl } = req.body;
    const product = await Product.findOne({ _id: req.params.id, vendor: vendor?._id });
    if (!product) return res.status(404).render("error", { title: "Not found", message: "Product not found." });
    if (!name || !category || !Number.isFinite(Number(price)) || Number(price) < 0) {
      req.session.error = "Enter a product name, category and valid price.";
      return res.redirect(`/vendor/products/${product._id}/edit`);
    }
    Object.assign(product, {
      name, description, price: Number(price), category,
      stock: Math.max(0, Number.parseInt(stock, 10) || 0),
      imageUrl: String(imageUrl || "").trim()
    });
    await product.save();
    req.session.success = "Product updated.";
    res.redirect("/vendor");
  } catch (err) { next(err); }
});

router.delete("/products/:id", requireRole("vendor"), async (req, res, next) => {
  try {
    const vendor = await getVendor(req.user._id);
    await Product.deleteOne({ _id: req.params.id, vendor: vendor?._id });
    req.session.success = "Product deleted.";
    res.redirect("/vendor");
  } catch (err) { next(err); }
});

module.exports = router;
