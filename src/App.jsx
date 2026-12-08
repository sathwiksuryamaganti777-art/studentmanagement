import { useEffect, useState } from "react";
import "./styles.css";

import { AdminPortal } from "./components/portals/AdminPortal";
import { StudentPortal } from "./components/portals/StudentPortal";
import { TeacherPortal } from "./components/portals/TeacherPortal";
import { Toast } from "./components/Toast";
import { useToast } from "./hooks/useToast";
import { apiRequest } from "./utils/api";

const DEMO_ACCOUNTS = [
  { role: "admin", label: "Administrator", email: "admin@demo.school", password: "admin123", icon: "🛡️" },
  { role: "teacher", label: "Teacher", email: "teacher@demo.school", password: "teacher123", icon: "📚" },
  { role: "teacher", label: "Teacher 2", email: "teacher2@demo.school", password: "teacher123", icon: "📐" },
  { role: "student", label: "Student", email: "student@demo.school", password: "student123", icon: "🎓" },
];

const ROLE_PATHS = { admin: "/admin", teacher: "/teacher", student: "/student" };

function currentPath() {
  return window.location.hash.replace(/^#/, "") || "/login";
}

function LoginPage({ onLogin, initialError }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => setError(initialError || ""), [initialError]);

  const fillAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try { await onLogin(email, password); }
    catch (loginError) { setError(loginError.message); }
    finally { setSubmitting(false); }
  };

  return (
    <main className="login-screen">
      <section className="login-layout">
        <div className="login-intro">
          <div className="brand-mark">🏫</div>
          <div className="eyebrow">CAMPUS PORTAL · ATTENDANCE DEMO</div>
          <h1>One campus.<br /><span>Every role.</span></h1>
          <p>Manage attendance and class records through dedicated administrator, teacher, and student workspaces.</p>
          <div className="login-note"><span>✨</span><span>API-backed demo with in-memory records. Data resets when the server restarts.</span></div>
        </div>
        <div className="login-card">
          <div className="login-card-heading"><div className="eyebrow">WELCOME BACK</div><h2>Sign in to your portal</h2><p>Choose an account or enter its demo credentials.</p></div>
          <form onSubmit={submit}>
            <label className="login-label" htmlFor="login-email">Email address</label>
            <input id="login-email" className="input login-input" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@demo.school" required />
            <label className="login-label" htmlFor="login-password">Password</label>
            <input id="login-password" className="input login-input" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="btn btn-primary login-submit" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span></button>
          </form>
          <div className="demo-accounts">
            <div className="demo-accounts-title">DEMO ACCOUNTS <span>Tap to fill</span></div>
            {DEMO_ACCOUNTS.map((account) => <button className="demo-account" type="button" key={account.email} onClick={() => fillAccount(account)}>
              <span className="demo-account-icon" aria-hidden="true">{account.icon}</span>
              <span className="demo-account-details"><strong>{account.label}</strong><span>{account.email}</span><small>Password: {account.password}</small></span>
              <span className="demo-account-arrow" aria-hidden="true">↗</span>
            </button>)}
          </div>
        </div>
      </section>
    </main>
  );
}

function PortalHeader({ account, onLogout }) {
  return <nav className="navbar portal-navbar">
    <div className="portal-brand"><span className="portal-brand-icon">🏫</span><span>Campus<span className="brand-light">Portal</span><small>ATTENDANCE WORKSPACE</small></span></div>
    <div className="navbar-actions portal-user-actions">
      <div className="signed-in-user"><span className="signed-in-avatar">{account.name[0]}</span><span><strong>{account.name}</strong><small>{account.role} · {account.email}</small></span></div>
      <button className="btn btn-secondary btn-sm logout-button" onClick={onLogout}>Sign out</button>
    </div>
  </nav>;
}

export default function App() {
  const [account, setAccount] = useState(null);
  const [route, setRoute] = useState(currentPath);
  const [booting, setBooting] = useState(true);
  const [authError, setAuthError] = useState("");
  const { toasts, toast } = useToast();

  useEffect(() => {
    const handleHashChange = () => setRoute(currentPath());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("campus_portal_token");
    if (!token) {
      setBooting(false);
      return;
    }
    apiRequest("/auth/session")
      .then(({ user }) => setAccount(user))
      .catch((error) => {
        sessionStorage.removeItem("campus_portal_token");
        setAuthError(error.message);
      })
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (booting) return;
    const expectedRoute = account ? ROLE_PATHS[account.role] : "/login";
    if (route !== expectedRoute) window.location.hash = expectedRoute;
  }, [account, booting, route]);

  const login = async (email, password) => {
    const result = await apiRequest("/auth/login", { method: "POST", body: { email, password } });
    sessionStorage.setItem("campus_portal_token", result.token);
    setAuthError("");
    setAccount(result.user);
    window.location.hash = ROLE_PATHS[result.user.role];
  };

  const logout = async () => {
    try { await apiRequest("/auth/logout", { method: "POST" }); }
    catch (error) { toast(error.message, "error"); }
    finally {
      sessionStorage.removeItem("campus_portal_token");
      setAccount(null);
      window.location.hash = "/login";
    }
  };

  if (booting) return <div className="center-box"><div className="spinner" /><p>Checking your demo session…</p></div>;

  return <div className="app portal-app">
    {account ? <>
      <PortalHeader account={account} onLogout={logout} />
      {route === "/admin" && account.role === "admin" && <AdminPortal toast={toast} />}
      {route === "/teacher" && account.role === "teacher" && <TeacherPortal toast={toast} />}
      {route === "/student" && account.role === "student" && <StudentPortal toast={toast} />}
    </> : <LoginPage onLogin={login} initialError={authError} />}
    <Toast toasts={toasts} />
  </div>;
}
