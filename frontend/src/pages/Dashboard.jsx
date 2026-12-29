import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import SnippetRow from "../components/SnippetRow.jsx";
import SnippetCard from "../components/SnippetCard.jsx";

export default function Dashboard() {
  const { user, token } = useAuth();
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [lang, setLang] = useState("all");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;
    api("/snippets", { token })
      .then((data) => {
        if (!cancelled) setSnippets(data.snippets);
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
  }, [token]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2200);
  };

  const handleDelete = async (snippet) => {
    if (!window.confirm(`Delete "${snippet.title}"? This cannot be undone.`)) return;
    try {
      await api(`/snippets/${snippet.id}`, { method: "DELETE", token });
      setSnippets((list) => list.filter((s) => s.id !== snippet.id));
      showToast("Snippet deleted");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCopy = async (snippet) => {
    const link = `${window.location.origin}/s/${snippet.share_id}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast("Share link copied");
    } catch {
      showToast(link);
    }
  };

  const languages = useMemo(
    () => [...new Set(snippets.map((s) => s.language))].sort(),
    [snippets]
  );

  const filtering = search.trim() !== "" || lang !== "all";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snippets.filter((s) => {
      const matchesLang = lang === "all" || s.language === lang;
      const matchesText =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q) ||
        (s.preview || "").toLowerCase().includes(q);
      return matchesLang && matchesText;
    });
  }, [snippets, search, lang]);

  const recent = useMemo(
    () =>
      [...snippets]
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 10),
    [snippets]
  );
  const publicOnes = snippets.filter((s) => s.is_public);
  const publicCount = publicOnes.length;

  const renderCard = (s) => (
    <SnippetCard key={s.id} snippet={s} onCopy={handleCopy} onDelete={handleDelete} />
  );

  return (
    <>
      <section className="dash-hero">
        <p className="dash-kicker">Your library</p>
        <h1>
          Welcome back, <span>{user?.name.split(" ")[0]}</span>
        </h1>
        <p className="muted">Everything you saved, ready to open, share or restore.</p>

        <div className="stats">
          <div className="stat"><b>{snippets.length}</b><span>Snippets</span></div>
          <div className="stat"><b>{publicCount}</b><span>Public</span></div>
          <div className="stat"><b>{snippets.length - publicCount}</b><span>Private</span></div>
          <div className="stat"><b>{languages.length}</b><span>Languages</span></div>
        </div>

        <Link to="/snippets/new" className="btn btn-red btn-lg">+ New Snippet</Link>
      </section>

      <div className="toolbar">
        <input
          className="search"
          type="text"
          placeholder="Search by title, language or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="chips">
          <button className={`chip ${lang === "all" ? "active" : ""}`} onClick={() => setLang("all")}>
            All
          </button>
          {languages.map((l) => (
            <button
              key={l}
              className={`chip ${lang === l ? "active" : ""}`}
              onClick={() => setLang(l)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="dash-error">{error}</div>}

      {loading && (
        <section className="srow">
          <h2>Loading your snippets...</h2>
          <div className="srow-scroll">
            {[1, 2, 3, 4].map((n) => (
              <div className="sk" key={n}></div>
            ))}
          </div>
        </section>
      )}

      {!loading && !error && snippets.length === 0 && (
        <div className="empty">
          <div className="empty-icon">📂</div>
          <h2>No snippets yet</h2>
          <p className="muted">Save your first piece of code and it will show up here.</p>
          <Link to="/snippets/new" className="btn btn-red btn-lg">Create your first snippet</Link>
        </div>
      )}

      {!loading && snippets.length > 0 && filtering && (
        <>
          <h2 className="grid-title">
            {filtered.length} result{filtered.length === 1 ? "" : "s"}
          </h2>
          {filtered.length === 0 ? (
            <p className="muted grid-title">Nothing matches your search.</p>
          ) : (
            <div className="sgrid">{filtered.map(renderCard)}</div>
          )}
        </>
      )}

      {!loading && snippets.length > 0 && !filtering && (
        <>
          <SnippetRow title="Recently updated" count={recent.length}>
            {recent.map(renderCard)}
          </SnippetRow>

          {publicOnes.length > 0 && (
            <SnippetRow title="Shared publicly" count={publicOnes.length}>
              {publicOnes.map(renderCard)}
            </SnippetRow>
          )}

          {languages.map((l) => {
            const items = snippets.filter((s) => s.language === l);
            return (
              <SnippetRow key={l} title={l.charAt(0).toUpperCase() + l.slice(1)} count={items.length}>
                {items.map(renderCard)}
              </SnippetRow>
            );
          })}
        </>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}