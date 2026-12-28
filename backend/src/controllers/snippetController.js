const crypto = require("crypto");
const pool = require("../config/db");

exports.createSnippet = async (req, res) => {
  try {
    let { title, content, language, is_public, expires_in_hours } = req.body;

    title = typeof title === "string" ? title.trim() : "";
    language = typeof language === "string" && language.trim() ? language.trim() : "plaintext";

    if (!title || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ message: "Title and content are required" });
    }
    if (title.length > 150) {
      return res.status(400).json({ message: "Title must be 150 characters or less" });
    }
    if (language.length > 50) {
      return res.status(400).json({ message: "Language must be 50 characters or less" });
    }
    if (content.length > 100000) {
      return res.status(400).json({ message: "Content must be 100000 characters or less" });
    }

    let hours = null;
    if (expires_in_hours !== undefined && expires_in_hours !== null) {
      hours = Number(expires_in_hours);
      if (!Number.isInteger(hours) || hours < 1 || hours > 8760) {
        return res.status(400).json({ message: "expires_in_hours must be a whole number from 1 to 8760" });
      }
    }

    const shareId = crypto.randomBytes(6).toString("hex");
    const expiresSql = hours ? "DATE_ADD(NOW(), INTERVAL ? HOUR)" : "NULL";
    const params = [req.user.id, title, content, language, is_public ? 1 : 0, shareId];
    if (hours) params.push(hours);

    const [result] = await pool.query(
      "INSERT INTO snippets (user_id, title, content, language, is_public, share_id, expires_at) VALUES (?, ?, ?, ?, ?, ?, " + expiresSql + ")",
      params
    );

    res.status(201).json({
      message: "Snippet created",
      snippet: {
        id: result.insertId,
        title,
        language,
        is_public: !!is_public,
        share_id: shareId,
        expires_in_hours: hours,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getMySnippets = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, title, language, is_public, share_id, expires_at, created_at, updated_at FROM snippets WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json({ count: rows.length, snippets: rows });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
exports.getSnippetById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, title, content, language, is_public, share_id, expires_at, created_at, updated_at FROM snippets WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Snippet not found" });
    }
    res.json({ snippet: rows[0] });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.updateSnippet = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM snippets WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Snippet not found" });
    }

    const old = rows[0];
    const title = req.body.title !== undefined ? req.body.title : old.title;
    const content = req.body.content !== undefined ? req.body.content : old.content;
    const language = req.body.language !== undefined ? req.body.language : old.language;
    const isPublic = req.body.is_public !== undefined ? (req.body.is_public ? 1 : 0) : old.is_public;

    if (!title || !content) {
      return res.status(400).json({ message: "Title and content cannot be empty" });
    }
    if (title.length > 150) {
      return res.status(400).json({ message: "Title must be 150 characters or less" });
    }

    await pool.query(
      "UPDATE snippets SET title = ?, content = ?, language = ?, is_public = ? WHERE id = ? AND user_id = ?",
      [title, content, language, isPublic, req.params.id, req.user.id]
    );

    res.json({ message: "Snippet updated" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.deleteSnippet = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM snippets WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Snippet not found" });
    }
    res.json({ message: "Snippet deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getSharedSnippet = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.title, s.content, s.language, s.created_at, u.name AS author
       FROM snippets s JOIN users u ON u.id = s.user_id
       WHERE s.share_id = ? AND s.is_public = 1
       AND (s.expires_at IS NULL OR s.expires_at > NOW())`,
      [req.params.shareId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Snippet not found or not public" });
    }
    res.json({ snippet: rows[0] });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};