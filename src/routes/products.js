const express = require("express");
const Product = require("../models/Product");
const VendorProfile = require("../models/VendorProfile");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.q) filter.name = { $regex: String(req.query.q).trim(), $options: "i" };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) {
      filter.price = { $lte: Number(req.query.maxPrice) };
    }
    const products = await Product.find(filter)
      .populate({ path: "vendor", match: { status: "approved" } })
      .sort({ createdAt: -1 });
    const visibleProducts = products.filter(p => p.vendor);
    const categories = await Product.distinct("category", { isActive: true });
    res.render("products/index", {
      title: "Shop local",
      products: visibleProducts,
      categories,
      filters: req.query
    });
  } catch (err) { next(err); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate("vendor");
    if (!product || !product.isActive || !product.vendor || product.vendor.status !== "approved") {
      return res.status(404).render("error", { title: "Product not found", message: "This product is unavailable." });
    }
    res.render("products/show", { title: product.name, product });
  } catch (err) { next(err); }
});

module.exports = router;
