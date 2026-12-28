const rateLimit = require("express-rate-limit");

const skipInTests = () => process.env.NODE_ENV === "test";

exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: { message: "Too many attempts. Please try again after 15 minutes" },
});

exports.apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: { message: "Too many requests. Please slow down" },
});