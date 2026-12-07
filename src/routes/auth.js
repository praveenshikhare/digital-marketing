const express = require("express");
const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const VendorProfile = require("../models/VendorProfile");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

router.get("/register", (req, res) => res.render("auth/register", { title: "Create account" }));
router.post("/register",
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").trim().isEmail().withMessage("Enter a valid email."),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters."),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        req.session.error = errors.array()[0].msg;
        return res.redirect("/register");
      }
      const { name, email, password } = req.body;
      const normalizedEmail = email.toLowerCase().trim();
      if (await User.findOne({ email: normalizedEmail })) {
        req.session.error = "An account with this email already exists.";
        return res.redirect("/register");
      }
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ name, email: normalizedEmail, passwordHash, role: "customer" });
      req.session.userId = user._id.toString();
      req.session.success = "Account created successfully.";
      res.redirect("/products");
    } catch (err) { next(err); }
  }
);

router.get("/login", (req, res) => res.render("auth/login", { title: "Log in" }));
router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const password = String(req.body.password || "");
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      req.session.error = "Invalid email or password.";
      return res.redirect("/login");
    }
    req.session.userId = user._id.toString();
    req.session.success = `Welcome, ${user.name}!`;
    if (user.role === "admin") return res.redirect("/admin");
    if (user.role === "vendor") return res.redirect("/vendor");
    res.redirect("/products");
  } catch (err) { next(err); }
});

router.post("/logout", requireLogin, (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie("connect.sid");
    res.redirect("/products");
  });
});

router.get("/become-vendor", requireLogin, (req, res) => {
  if (req.user.role !== "customer" && req.user.role !== "vendor") return res.redirect("/admin");
  res.render("vendors/apply", { title: "Register your shop" });
});

router.post("/become-vendor", requireLogin, async (req, res, next) => {
  try {
    if (req.user.role === "vendor") {
      req.session.error = "Your account is already a vendor account.";
      return res.redirect("/vendor");
    }
    const { shopName, phone, address, locality, category, description } = req.body;
    if (![shopName, phone, address, locality, category].every(v => String(v || "").trim())) {
      req.session.error = "Please complete all required shop fields.";
      return res.redirect("/become-vendor");
    }
    const existing = await VendorProfile.findOne({ user: req.user._id });
    if (existing) {
      req.session.error = "You have already submitted a vendor application.";
      return res.redirect("/become-vendor");
    }
    await VendorProfile.create({ user: req.user._id, shopName, phone, address, locality, category, description });
    await User.findByIdAndUpdate(req.user._id, { role: "vendor" });
    req.session.success = "Shop application submitted. You can add products after admin approval.";
    res.redirect("/vendor");
  } catch (err) { next(err); }
});

module.exports = router;
