import { useNavigate } from "react-router-dom";
import { langGradient } from "../langColors.js";

function expiryLabel(expiresAt) {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return { text: "Expired", expired: true };
  const hours = Math.ceil(ms / 3600000);
  if (hours < 48) return { text: `Expires in ${hours}h`, expired: false };
  return { text: `Expires in ${Math.ceil(hours / 24)}d`, expired: false };
}

export default function SnippetCard({ snippet, onCopy, onDelete }) {
  const navigate = useNavigate();
  const expiry = expiryLabel(snippet.expires_at);
  const isPublic = !!snippet.is_public;
  const open = () => navigate(`/snippets/${snippet.id}`);

  return (
    <article className="scard" onClick={open}>
      <div className="scard-top" style={{ background: langGradient(snippet.language) }}>
        <span className="scard-lang">{snippet.language}</span>
        <span className="scard-mark">{"</>"}</span>
      </div>

      <div className="scard-body">
        <h3 title={snippet.title}>{snippet.title}</h3>
        <pre className="scard-preview">{snippet.preview}</pre>
        <div className="scard-badges">
          <span className={`badge ${isPublic ? "badge-public" : "badge-private"}`}>
            {isPublic ? "Public" : "Private"}
          </span>
          {expiry && (
            <span className={`badge ${expiry.expired ? "badge-expired" : "badge-time"}`}>
              {expiry.text}
            </span>
          )}
        </div>
      </div>

      <div className="scard-actions" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={open}>▶ Open</button>
        {isPublic && !(expiry && expiry.expired) && (
          <button className="icon-btn" onClick={() => onCopy(snippet)}>🔗 Copy link</button>
        )}
        <button className="icon-btn icon-danger" onClick={() => onDelete(snippet)}>🗑</button>
      </div>
    </article>
  );
}