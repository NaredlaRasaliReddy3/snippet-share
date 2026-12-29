import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";

function Placeholder({ title }) {
  return (
    <div className="page-pad">
      <h1>{title}</h1>
      <p className="muted">Coming in the next step.</p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Placeholder title="Sign In" />} />
        <Route path="/signup" element={<Placeholder title="Sign Up" />} />
      </Routes>
    </>
  );
}