import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import SnippetEditor from "./pages/SnippetEditor.jsx";
import VersionHistory from "./pages/VersionHistory.jsx";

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
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/snippets/new"
          element={
            <ProtectedRoute>
              <SnippetEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/snippets/:id"
          element={
            <ProtectedRoute>
              <SnippetEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/snippets/:id/history"
          element={
            <ProtectedRoute>
              <VersionHistory />
            </ProtectedRoute>
          }
        />
        <Route path="/s/:shareId" element={<Placeholder title="Shared Snippet" />} />
      </Routes>
    </>
  );
}