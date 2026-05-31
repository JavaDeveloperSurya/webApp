import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";
import { AuthShell, Field } from "./Login";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

export default function Register() {
  const { register } = useAuth();
  const [username, setUsername] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [available, setAvailable] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!USERNAME_RE.test(username)) {
      setAvailable(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.post("/auth/check-username", { username });
        setAvailable(res.data.available);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [username]);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!USERNAME_RE.test(username))
      return setErr("Username: 3-20 chars, letters/numbers/underscore");
    if (secretKey.length < 4) return setErr("Secret key must be at least 4 characters");
    setLoading(true);
    try {
      await register(username.trim(), secretKey);
    } catch (e) {
      setErr(e.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Just pick a unique username & a secret key">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Field label="Username" value={username} onChange={setUsername} placeholder="choose_a_name" />
          {username && (
            <p className={`text-xs mt-1 ${available ? "text-green-400" : "text-red-400"}`}>
              {!USERNAME_RE.test(username)
                ? "3-20 chars, letters/numbers/underscore only"
                : available === null
                ? "Checking…"
                : available
                ? "✓ Available"
                : "✗ Already taken"}
            </p>
          )}
        </div>
        <Field
          label="Secret Key"
          type="password"
          value={secretKey}
          onChange={setSecretKey}
          placeholder="Used to log in later"
        />
        <p className="text-tg-muted text-xs">
          ⚠️ Remember your secret key — there's no email/phone recovery.
        </p>
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button
          disabled={loading || available === false}
          className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-60 transition"
          style={{ background: "var(--accent)" }}
        >
          {loading ? "Creating…" : "Create Account"}
        </button>
      </form>
      <p className="text-center text-tg-muted text-sm mt-6">
        Already have an account?{" "}
        <Link to="/login" className="font-medium" style={{ color: "var(--accent)" }}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
