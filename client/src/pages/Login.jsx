import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(username.trim(), secretKey);
    } catch (e) {
      setErr(e.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in with your username & secret key">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Username" value={username} onChange={setUsername} placeholder="your_username" />
        <Field label="Secret Key" type="password" value={secretKey} onChange={setSecretKey} placeholder="••••••" />
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button
          disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-60 transition"
          style={{ background: "var(--accent)" }}
        >
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>
      <p className="text-center text-tg-muted text-sm mt-6">
        New here?{" "}
        <Link to="/register" className="text-tg-blue font-medium" style={{ color: "var(--accent)" }}>
          Create account
        </Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-tg-dark px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mb-4 shadow-lg"
            style={{ background: "var(--accent)" }}
          >
            <svg width="44" height="44" viewBox="0 0 64 64" fill="#fff">
              <path d="M14 31l34-13c1.6-.6 3 .4 2.5 2.8l-5.8 27c-.4 1.8-1.5 2.2-3 1.4l-8.3-6.1-4 3.9c-.5.5-.9.9-1.8.9l.6-9 16.8-15.2c.7-.6-.2-1-1.1-.4L20.7 36.6l-9-2.8c-1.9-.6-2-1.9.4-2.8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-tg-text">{title}</h1>
          <p className="text-tg-muted text-sm mt-1">{subtitle}</p>
        </div>
        <div className="bg-tg-panel rounded-2xl p-6 shadow-xl">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, value, onChange, type = "text", placeholder }) {
  return (
    <label className="block">
      <span className="text-tg-muted text-xs uppercase tracking-wide">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full bg-tg-panel2 text-tg-text rounded-xl px-4 py-3 outline-none focus:ring-2 ring-tg-blue placeholder:text-tg-muted"
        style={{ "--tw-ring-color": "var(--accent)" }}
      />
    </label>
  );
}
