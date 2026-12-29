import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import SnippetEditor from "./pages/SnippetEditor.jsx";
import VersionHistory from "./pages/VersionHistory.jsx";
import SharedSnippet from "./pages/SharedSnippet.jsx";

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
        <Route path="/s/:shareId" element={<SharedSnippet />} />
        <Route
          path="*"
          element={
            <div className="share-page">
              <div className="empty">
                <div className="empty-icon">🧭</div>
                <h2>Page not found</h2>
                <p className="muted">That address doesn't exist.</p>
              </div>
            </div>
          }
        />
      </Routes>
    </>
  );
}