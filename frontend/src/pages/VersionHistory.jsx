import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import hljs from "highlight.js/lib/common";
import "highlight.js/styles/github-dark.css";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { diffLines } from "../diff.js";

const hlName = (l) => (l === "html" ? "xml" : l);
const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function VersionHistory() {
  const { id } = useParams();
  const { token } = useAuth();

  const [current, setCurrent] = useState(null);
  const [versions, setVersions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [version, setVersion] = useState(null);
  const [mode, setMode] = useState("changes");
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };

  const load = useCallback(async () => {
    const [snip, vers] = await Promise.all([
      api(`/snippets/${id}`, { token }),
      api(`/snippets/${id}/versions`, { token }),
    ]);
    setCurrent(snip.snippet);
    setVersions(vers.versions);
    return vers.versions;
  }, [id, token]);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((list) => {
        if (!cancelled && list.length) setSelected(list[0].version_number);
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
  }, [load]);

  useEffect(() => {
    if (selected == null) {
      setVersion(null);
      return;
    }
    let cancelled = false;
    api(`/snippets/${id}/versions/${selected}`, { token })
      .then((data) => {
        if (!cancelled) setVersion(data.version);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, selected, token]);

  const diff = useMemo(
    () => (current && version ? diffLines(current.content, version.content) : null),
    [current, version]
  );
  const added = diff ? diff.filter((d) => d.t === "add").length : 0;
  const removed = diff ? diff.filter((d) => d.t === "del").length : 0;
  const identical = current && version && current.content === version.content;

  const highlighted = useMemo(() => {
    if (!version) return "";
    try {
      return hljs.highlight(version.content, {
        language: hlName(version.language),
        ignoreIllegals: true,
      }).value;
    } catch {
      return escapeHtml(version.content);
    }
  }, [version]);

  const handleRestore = async () => {
    if (
      !window.confirm(
        `Restore version ${selected}? Your current text will be saved as a new version first.`
      )
    )
      return;
    setRestoring(true);
    try {
      const data = await api(`/snippets/${id}/versions/${selected}/restore`, {
        method: "POST",
        token,
      });
      const list = await load();
      setSelected(list.length ? list[0].version_number : null);
      showToast(`Restored. Previous text saved as version ${data.saved_version}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setRestoring(false);
    }
  };

  if (loading) {
    return (
      <div className="editor-page">
        <p className="muted">Loading history...</p>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="editor-page">
        <Link to="/dashboard" className="back-link">← Back to dashboard</Link>
        <div className="dash-error">{error || "Snippet not found"}</div>
      </div>
    );
  }

  return (
    <div className="editor-page">
      <div className="editor-head">
        <Link to={`/snippets/${id}`} className="back-link">← Back to editor</Link>
        <Link to="/dashboard" className="back-link">Dashboard</Link>
      </div>

      <h1 className="hist-title">{current.title}</h1>
      <p className="muted">
        {versions.length} saved version{versions.length === 1 ? "" : "s"} · every edit keeps the
        text it replaced
      </p>

      {error && <div className="auth-error" style={{ marginTop: 16 }}>{error}</div>}

      {versions.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🕘</div>
          <h2>No history yet</h2>
          <p className="muted">
            A version is saved each time you change the title, code or language. Edit this snippet
            and save to start the timeline.
          </p>
          <Link to={`/snippets/${id}`} className="btn btn-red btn-lg">Go to editor</Link>
        </div>
      ) : (
        <div className="hist-grid">
          <aside className="hist-list">
            <div className="hist-current">
              <span className="hist-dot live"></span>
              <div>
                <b>Current version</b>
                <small>Updated {new Date(current.updated_at).toLocaleString()}</small>
              </div>
            </div>

            {versions.map((v) => (
              <button
                key={v.version_number}
                className={`hist-item ${selected === v.version_number ? "active" : ""}`}
                onClick={() => setSelected(v.version_number)}
              >
                <span className="hist-dot"></span>
                <div>
                  <b>Version {v.version_number}</b>
                  <small>{new Date(v.created_at).toLocaleString()}</small>
                  <small className="hist-sub">{v.title}</small>
                </div>
              </button>
            ))}
          </aside>

          <section className="hist-main">
            {!version ? (
              <p className="muted">Loading version...</p>
            ) : (
              <>
                <div className="hist-bar">
                  <div>
                    <h2>Version {version.version_number}</h2>
                    <span className="muted">
                      {version.language} · saved {new Date(version.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="hist-bar-actions">
                    <div className="tabs">
                      <button
                        className={`tab ${mode === "changes" ? "active" : ""}`}
                        onClick={() => setMode("changes")}
                      >
                        Changes
                      </button>
                      <button
                        className={`tab ${mode === "code" ? "active" : ""}`}
                        onClick={() => setMode("code")}
                      >
                        Code
                      </button>
                    </div>
                    <button
                      className="btn btn-red"
                      onClick={handleRestore}
                      disabled={restoring || identical}
                    >
                      {restoring ? "Restoring..." : "↩ Restore this version"}
                    </button>
                  </div>
                </div>

                {identical && (
                  <div className="hist-note">This version is identical to the current text.</div>
                )}

                {mode === "code" ? (
                  <div className="preview-box">
                    <pre>
                      <code
                        className="hljs"
                        dangerouslySetInnerHTML={{ __html: highlighted || " " }}
                      />
                    </pre>
                  </div>
                ) : diff ? (
                  <>
                    <div className="diff-summary">
                      <span className="diff-plus">+{added} added back</span>
                      <span className="diff-minus">-{removed} removed</span>
                      <span className="muted">compared with the current text</span>
                    </div>
                    <div className="diff-box">
                      {diff.map((d, i) => (
                        <div key={i} className={`diff-line diff-${d.t}`}>
                          <span className="diff-sign">
                            {d.t === "add" ? "+" : d.t === "del" ? "-" : " "}
                          </span>
                          <span>{d.s || " "}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="hist-note">This snippet is too large to compare. Use the Code tab.</div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}