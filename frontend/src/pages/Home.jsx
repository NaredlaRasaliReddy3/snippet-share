import { Link } from "react-router-dom";

const features = [
  { icon: "🔐", title: "Secure Accounts", text: "JWT login and bcrypt-hashed passwords keep your snippets private." },
  { icon: "🔗", title: "Share With a Link", text: "Make a snippet public and send a short link. No login needed to view it." },
  { icon: "🕘", title: "Version History", text: "Every edit is saved. Restore an older version any time." },
  { icon: "⏳", title: "Auto Expiry", text: "Set a snippet to disappear after a number of hours." },
  { icon: "🛡️", title: "Protected API", text: "Helmet headers and rate limiting guard every request." },
  { icon: "✅", title: "Fully Tested", text: "28 automated tests run on every push with GitHub Actions." },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>
            Save code. Share it. <span>Never lose a version.</span>
          </h1>
          <p>
            Keep your snippets in one place, share them with a link, and roll back to any earlier
            version in one click.
          </p>
          <div className="hero-buttons">
            <Link to="/signup" className="btn btn-red btn-lg">Get Started</Link>
            <Link to="/login" className="btn btn-light btn-lg">Sign In</Link>
          </div>
        </div>

        <div className="hero-code">
          <div className="code-card">
            <div className="code-top">
              <span className="dot" style={{ background: "#ff5f56" }}></span>
              <span className="dot" style={{ background: "#ffbd2e" }}></span>
              <span className="dot" style={{ background: "#27c93f" }}></span>
              <span className="code-title">hello.py</span>
            </div>
            <pre className="code-body">
              <span className="c-key">def</span> <span className="c-fn">greet</span>(name):{"\n"}
              {"    "}<span className="c-key">return</span> <span className="c-str">f"Hello, {"{name}"}!"</span>{"\n\n"}
              <span className="c-fn">print</span>(greet(<span className="c-str">"World"</span>))
            </pre>
          </div>
        </div>
      </section>

      <section className="row">
        <h2>Why SnippetShare</h2>
        <div className="row-scroll">
          {features.map((f) => (
            <div className="tile" key={f.title}>
              <div className="tile-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="footer">
        <p>Built with React, Node.js, Express and MySQL.</p>
      </footer>
    </>
  );
}