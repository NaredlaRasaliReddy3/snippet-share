import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="page-pad">
      <h1>Welcome, {user?.name}</h1>
      <p className="muted">Your snippets will appear here in the next step.</p>
    </div>
  );
}