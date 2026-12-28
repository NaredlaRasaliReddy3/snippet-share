const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const snippetRoutes = require("./routes/snippetRoutes");
const shareRoutes = require("./routes/shareRoutes");
const { authLimiter, apiLimiter } = require("./middleware/rateLimiter");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT NOW() AS time");
    res.json({ status: "ok", time: rows[0].time });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/snippets", snippetRoutes);
app.use("/api/share", shareRoutes);

module.exports = app;