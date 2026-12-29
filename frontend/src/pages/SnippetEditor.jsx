import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import hljs from "highlight.js/lib/common";
import "highlight.js/styles/github-dark.css";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const LANGS = [
  "python", "javascript", "typescript", "java", "c", "cpp",
  "sql", "html", "css", "bash", "json", "plaintext",
];

const hlName = (l) => (l === "html" ? "xml" : l);
const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function SnippetEditor() {
  const { id } = useParams();
  const isNew = !id;
  const { token } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState("python");
  const [isPublic, setIsPublic] = useState(false);
  const [expiresIn, setExpiresIn] = useState("");
  const [shareId, setShareId] = useState("");
  const [expiresAt, setExpiresAt] = useState(null);

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState("edit");
  const gutterRef = useRef(null);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    api(`/snippets/${id}`, { token })
      .then((data) => {
        if (cancelled) return;
        const s = data.snippet;
        setTitle(s.title);
        setContent(s.content);
        setLanguage(s.language);
        setIsPublic(!!s.is_public);
        setShareId(s.share_id);
        setExpiresAt(s.expires_at);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew, token]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2200);
  };

  const lineCount = content.split("\n").length;
  const gutterText = useMemo(
    () => Array.from({ length: lineCount }, (_, i) => i + 1).join("\n"),
    [lineCount]
  );

  const highlighted = useMemo(() => {
    try {
      return hljs.highlight(content, { language: hlName(language), ignoreIllegals: true }).value;
    } catch {
      return escapeHtml(content);
    }
  }, [content, language]);

  const handleSave = async () => {
    setError("");
    if (!title.trim()) return setError("Please enter a title");
    if (!content.trim()) return setError("Please enter some code");

    setSaving(true);
    try {
      if (isNew) {
        const body = { title, content, language, is_public: isPublic };
        if (expiresIn !== "") body.expires_in_hours = Number(expiresIn);
        const data = await api("/snippets", { method: "POST", token, body });
        navigate(`/snippets/${data.snippet.id}`, { replace: true });
      } else {
        const data = await api(`/snippets/${id}`, {
          method: "PUT",
          token,
          body: { title, content, language, is_public: isPublic },
        });
        showToast(
          data.saved_version
            ? `Saved. Previous text kept as version ${data.saved_version}`
            : "Saved"
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await api(`/snippets/${id}`, { method: "DELETE", token });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(content);
      showToast("Code copied");
    } catch {
      showToast("Could not copy");
    }
  };

  const copyLink = async () => {
    const link = `${window.location.origin}/s/${shareId}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast("Share link copied");
    } catch {
      showToast(link);
    }
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      handleSave();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const t = e.target;
      const start = t.selectionStart;
      const end = t.selectionEnd;
      setContent(content.slice(0, start) + "  " + content.slice(end));
      requestAnimationFrame(() => {
        t.selectionStart = t.selectionEnd = start + 2;
      });
    }
  };

  if (loading) {
    return (
      <div className="editor-page">
        <p className="muted">Loading snippet...</p>
      </div>
    );
  }

  if (!isNew && error && !title) {
    return (
      <div className="editor-page">
        <Link to="/dashboard" className="back-link">← Back to dashboard</Link>
        <div className="dash-error">{error}</div>
      </div>
    );
  }

  const expired = expiresAt && new Date(expiresAt) <= new Date();

  return (
    <div className="editor-page">
      <div className="editor-head">
        <Link to="/dashboard" className="back-link">← Back to dashboard</Link>
                <div className="editor-actions">
          {!isNew && isPublic && !expired && (
            <button className="btn btn-light" onClick={copyLink}>🔗 Copy share link</button>
          )}
          {!isNew && (
            <Link to={`/snippets/${id}/history`} className="btn btn-light">🕘 History</Link>
          )}
          <button className="btn btn-light" onClick={copyCode}>📋 Copy code</button>
          {!isNew && (
            <button className="btn btn-light danger-hover" onClick={handleDelete}>🗑 Delete</button>
          )}
          <button className="btn btn-red" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : isNew ? "Create snippet" : "Save changes"}
          </button>
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}

      <input
        className="title-input"
        type="text"
        placeholder="Snippet title"
        maxLength={150}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div className="meta-row">
        <label className="field">
          Language
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </label>

        <label className="field">
          Visibility
          <select value={isPublic ? "public" : "private"} onChange={(e) => setIsPublic(e.target.value === "public")}>
            <option value="private">Private</option>
            <option value="public">Public (anyone with the link)</option>
          </select>
        </label>

        {isNew ? (
          <label className="field">
            Expires after (hours)
            <input
              type="number"
              min="1"
              max="8760"
              placeholder="Never"
              value={expiresIn}
              onChange={(e) => setExpiresIn(e.target.value)}
            />
          </label>
        ) : (
          <div className="field">
            Expiry
            <span className="field-value">
              {expiresAt ? (expired ? "Expired" : new Date(expiresAt).toLocaleString()) : "Never"}
            </span>
          </div>
        )}
      </div>

      <div className="tabs">
        <button className={`tab ${tab === "edit" ? "active" : ""}`} onClick={() => setTab("edit")}>Edit</button>
        <button className={`tab ${tab === "preview" ? "active" : ""}`} onClick={() => setTab("preview")}>Preview</button>
      </div>

      {tab === "edit" ? (
        <div className="code-editor">
          <pre className="gutter" ref={gutterRef}>{gutterText}</pre>
          <textarea
            spellCheck={false}
            wrap="off"
            value={content}
            maxLength={100000}
            placeholder="Paste or type your code here..."
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={onKeyDown}
            onScroll={(e) => {
              if (gutterRef.current) gutterRef.current.scrollTop = e.target.scrollTop;
            }}
          />
        </div>
      ) : (
        <div className="preview-box">
          <pre>
            <code className="hljs" dangerouslySetInnerHTML={{ __html: highlighted || " " }} />
          </pre>
        </div>
      )}

      <div className="editor-foot">
        <span>{lineCount} lines · {content.length.toLocaleString()} / 100,000 characters</span>
        <span>Tip: press Ctrl + S to save</span>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}