const User = require("../models/User");

async function attachUser(req, res, next) {
  try {
    res.locals.currentUser = null;
    if (req.session.userId) {
      const user = await User.findById(req.session.userId).select("_id name email role");
      if (user) {
        req.user = user;
        res.locals.currentUser = user;
      } else {
        delete req.session.userId;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

function flashMessages(req, res, next) {
  res.locals.success = req.session.success || "";
  res.locals.error = req.session.error || "";
  delete req.session.success;
  delete req.session.error;
  next();
}

function requireLogin(req, res, next) {
  if (!req.user) {
    req.session.error = "Please log in first.";
    return res.redirect("/login");
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      req.session.error = "Please log in first.";
      return res.redirect("/login");
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).render("error", {
        title: "Access denied",
        message: "You do not have permission to open this page."
      });
    }
    next();
  };
}

module.exports = { attachUser, flashMessages, requireLogin, requireRole };
