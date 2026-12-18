const express = require("express");
const cors = require("cors");
const pool = require("./config/db");

const app = express();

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

module.exports = app;