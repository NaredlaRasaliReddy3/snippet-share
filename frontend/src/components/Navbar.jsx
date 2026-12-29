import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`navbar ${scrolled ? "navbar-solid" : ""}`}>
      <Link to="/" className="logo">SNIPPETSHARE</Link>
      <nav className="nav-actions">
        <Link to="/login" className="btn btn-ghost">Sign In</Link>
        <Link to="/signup" className="btn btn-red">Get Started</Link>
      </nav>
    </header>
  );
}