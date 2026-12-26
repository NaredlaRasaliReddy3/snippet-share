const crypto = require("crypto");
const pool = require("../config/db");

exports.createSnippet = async (req, res) => {
  try {
    const { title, content, language, is_public } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }
    if (title.length > 150) {
      return res.status(400).json({ message: "Title must be 150 characters or less" });
    }

    const shareId = crypto.randomBytes(6).toString("hex");

    const [result] = await pool.query(
      "INSERT INTO snippets (user_id, title, content, language, is_public, share_id) VALUES (?, ?, ?, ?, ?, ?)",
      [req.user.id, title, content, language || "plaintext", is_public ? 1 : 0, shareId]
    );

    res.status(201).json({
      message: "Snippet created",
      snippet: {
        id: result.insertId,
        title,
        language: language || "plaintext",
        is_public: !!is_public,
        share_id: shareId,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getMySnippets = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, title, language, is_public, share_id, created_at, updated_at FROM snippets WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json({ count: rows.length, snippets: rows });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};