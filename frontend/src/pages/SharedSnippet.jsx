import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import hljs from "highlight.js/lib/common";
import "highlight.js/styles/github-dark.css";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { langGradient } from "../langColors.js";

const EXT = {
  python: "py", javascript: "js", typescript: "ts", java: "java", c: "c",
  cpp: "cpp", sql: "sql", html: "html", css: "css", bash: "sh",
  json: "json", plaintext: "txt",
};

const hlName = (l) => (l === "html" ? "xml" : l);
const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function SharedSnippet() {
  const { shareId } = useParams();
  const { user } = useAuth();
  const [snippet, setSnippet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setError("");
    api(`/share/${shareId}`)
      .then((data) => {
        if (!cancelled) setSnippet(data.snippet);
      })
      .catch((err) => {
        if (cancelled) return;
        if (/not found|not public/i.test(err.message)) setNotFound(true);
        else setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  useEffect(() => {
    if (snippet) document.title = `${snippet.title} · SnippetShare`;
    return () => {
      document.title = "SnippetShare";
    };
  }, [snippet]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2200);
  };

  const lines = snippet ? snippet.content.split("\n").length : 0;
  const gutterText = useMemo(
    () => Array.from({ length: lines }, (_, i) => i + 1).join("\n"),
    [lines]
  );

  const highlighted = useMemo(() => {
    if (!snippet) return "";
    try {
      return hljs.highlight(snippet.content, {
        language: hlName(snippet.language),
        ignoreIllegals: true,
      }).value;
    } catch {
      return escapeHtml(snippet.content);
    }
  }, [snippet]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(snippet.content);
      showToast("Code copied");
    } catch {
      showToast("Could not copy");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied");
    } catch {
      showToast(window.location.href);
    }
  };

  const download = () => {
    const ext = EXT[snippet.language] || "txt";
    const name = snippet.title.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "snippet";
    const blob = new Blob([snippet.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="share-page">
        <div className="sk share-sk"></div>
      </div>
    );
  }

  if (notFound || error) {
    return (
      <div className="share-page">
        <div className="empty">
          <div className="empty-icon">{notFound ? "🔒" : "⚠️"}</div>
          <h2>{notFound ? "This snippet isn't available" : "Something went wrong"}</h2>
          <p className="muted">
            {notFound
              ? "The link may be wrong, the snippet may be private, or it may have expired."
              : error}
          </p>
          <Link to="/" className="btn btn-red btn-lg">Go to SnippetShare</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="share-page">
      <div className="share-banner" style={{ background: langGradient(snippet.language) }}>
        <span className="scard-lang">{snippet.language}</span>
        <h1>{snippet.title}</h1>
        <p>
          Shared by <b>{snippet.author}</b> · {new Date(snippet.created_at).toLocaleDateString()} ·{" "}
          {lines} line{lines === 1 ? "" : "s"}
        </p>
      </div>

      <div className="share-actions">
        <button className="btn btn-red" onClick={copyCode}>📋 Copy code</button>
        <button className="btn btn-light" onClick={copyLink}>🔗 Copy link</button>
        <button className="btn btn-light" onClick={download}>⬇ Download</button>
      </div>

      <div className="share-code">
        <pre className="gutter share-gutter">{gutterText}</pre>
        <pre className="share-pre">
          <code className="hljs" dangerouslySetInnerHTML={{ __html: highlighted || " " }} />
        </pre>
      </div>

      <div className="share-cta">
        {user ? (
          <>
            <h2>Save your own snippets</h2>
            <p className="muted">Keep your code organized, with history you can restore.</p>
            <Link to="/dashboard" className="btn btn-red btn-lg">Open my dashboard</Link>
          </>
        ) : (
          <>
            <h2>Want to save and share your own code?</h2>
            <p className="muted">Create a free account and get version history and share links.</p>
            <Link to="/signup" className="btn btn-red btn-lg">Get Started</Link>
          </>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}