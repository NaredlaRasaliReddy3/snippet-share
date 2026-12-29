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
      "SELECT id, title, language, is_public, share_id, expires_at, LEFT(content, 160) AS preview, created_at, updated_at FROM snippets WHERE user_id = ? ORDER BY created_at DESC",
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

const saveVersion = async (conn, snippet) => {
  const [[row]] = await conn.query(
    "SELECT COALESCE(MAX(version_number), 0) + 1 AS next FROM snippet_versions WHERE snippet_id = ?",
    [snippet.id]
  );
  await conn.query(
    "INSERT INTO snippet_versions (snippet_id, version_number, title, content, language) VALUES (?, ?, ?, ?, ?)",
    [snippet.id, row.next, snippet.title, snippet.content, snippet.language]
  );
  return row.next;
};

exports.updateSnippet = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT * FROM snippets WHERE id = ? AND user_id = ? FOR UPDATE",
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Snippet not found" });
    }

    const old = rows[0];
    const title = req.body.title !== undefined ? String(req.body.title).trim() : old.title;
    const content = req.body.content !== undefined ? req.body.content : old.content;
    const language = req.body.language !== undefined ? String(req.body.language).trim() : old.language;
    const isPublic = req.body.is_public !== undefined ? (req.body.is_public ? 1 : 0) : old.is_public;

    if (!title || typeof content !== "string" || !content.trim() || !language) {
      await conn.rollback();
      return res.status(400).json({ message: "Title, content and language cannot be empty" });
    }
    if (title.length > 150 || language.length > 50 || content.length > 100000) {
      await conn.rollback();
      return res.status(400).json({ message: "Title, language or content is too long" });
    }

    const changed =
      title !== old.title || content !== old.content || language !== old.language;

    let savedVersion = null;
    if (changed) {
      savedVersion = await saveVersion(conn, old);
    }

    await conn.query(
      "UPDATE snippets SET title = ?, content = ?, language = ?, is_public = ? WHERE id = ? AND user_id = ?",
      [title, content, language, isPublic, req.params.id, req.user.id]
    );

    await conn.commit();
    res.json({ message: "Snippet updated", saved_version: savedVersion });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: "Server error", error: err.message });
  } finally {
    conn.release();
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
exports.getVersions = async (req, res) => {
  try {
    const [owned] = await pool.query(
      "SELECT id FROM snippets WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (owned.length === 0) {
      return res.status(404).json({ message: "Snippet not found" });
    }

    const [versions] = await pool.query(
      "SELECT version_number, title, language, created_at FROM snippet_versions WHERE snippet_id = ? ORDER BY version_number DESC",
      [req.params.id]
    );
    res.json({ count: versions.length, versions });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getVersion = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT v.version_number, v.title, v.content, v.language, v.created_at
       FROM snippet_versions v JOIN snippets s ON s.id = v.snippet_id
       WHERE v.snippet_id = ? AND v.version_number = ? AND s.user_id = ?`,
      [req.params.id, req.params.versionNumber, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Version not found" });
    }
    res.json({ version: rows[0] });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.restoreVersion = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [snippets] = await conn.query(
      "SELECT * FROM snippets WHERE id = ? AND user_id = ? FOR UPDATE",
      [req.params.id, req.user.id]
    );
    if (snippets.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Snippet not found" });
    }

    const [versions] = await conn.query(
      "SELECT title, content, language FROM snippet_versions WHERE snippet_id = ? AND version_number = ?",
      [req.params.id, req.params.versionNumber]
    );
    if (versions.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Version not found" });
    }

    const savedVersion = await saveVersion(conn, snippets[0]);
    const v = versions[0];

    await conn.query(
      "UPDATE snippets SET title = ?, content = ?, language = ? WHERE id = ? AND user_id = ?",
      [v.title, v.content, v.language, req.params.id, req.user.id]
    );

    await conn.commit();
    res.json({ message: "Version restored", saved_version: savedVersion });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: "Server error", error: err.message });
  } finally {
    conn.release();
  }
};
