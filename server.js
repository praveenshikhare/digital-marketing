require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const methodOverride = require("method-override");
const path = require("path");

const authRoutes = require("./src/routes/auth");
const productRoutes = require("./src/routes/products");
const vendorRoutes = require("./src/routes/vendors");
const cartRoutes = require("./src/routes/cart");
const orderRoutes = require("./src/routes/orders");
const adminRoutes = require("./src/routes/admin");
const { attachUser, flashMessages } = require("./src/middleware/auth");

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing. Copy .env.example to .env and set it.");
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "src", "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    //mongoUrl: process.env.MONGODB_URI,
    mongoUrl: process.env.ATLASDB_URL,

    collectionName: "sessions",
    ttl: 14 * 24 * 60 * 60
  }),
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 14 * 24 * 60 * 60 * 1000
  }
}));

app.use(attachUser);
app.use(flashMessages);

app.get("/", (req, res) => res.redirect("/products"));
app.use("/", authRoutes);
app.use("/products", productRoutes);
app.use("/vendor", vendorRoutes);
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => res.status(404).render("error", {
  title: "Page not found",
  message: "The page you requested does not exist."
}));

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).render("error", {
    title: status === 500 ? "Something went wrong" : "Request error",
    message: status === 500 ? "Please try again. Check the server terminal for details." : err.message
  });
});

mongoose.connect(process.env.ATLASDB_URL)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Marketplace running at http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
