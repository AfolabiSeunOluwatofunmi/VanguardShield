"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type LoginResponse = {
  user?: { id: string; email: string; name: string; role: string; plan: string };
  error?: string;
  message?: string;
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setIsError(false);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMsg("Please enter a valid email address");
      setIsError(true);
      return;
    }
    if (password.length < 6) {
      setMsg("Password must be at least 6 characters");
      setIsError(true);
      return;
    }
    setLoading(true);
    setMsg("Signing you in...");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as LoginResponse;
      // FIX: success = res.ok only. Server sets httpOnly cookie, no token in JSON.
      if (!res.ok) {
        setMsg(data.error || data.message || "Invalid email or password");
        setIsError(true);
        setLoading(false);
        return;
      }
      setMsg("Login successful! Redirecting to your Vault...");
      setIsError(false);
      router.push("/dashboard/upload");
      router.refresh();
    } catch {
      setMsg("Server error. Is npm run dev running?");
      setIsError(true);
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 420, background: "#fff", borderRadius: 16, padding: 32, boxShadow: "0 20px 50px rgba(0,0,0,0.4)" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 40 }}>🛡️</div>
          <h1 style={{ margin: "8px 0 4px", fontSize: 24, fontWeight: 800 }}>VanguardShield</h1>
          <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>Welcome back, Creator. Sign in to your Vault.</p>
        </div>
        <form onSubmit={onLogin}>
          <label htmlFor="email" style={{ fontSize: 13, fontWeight: 600 }}>Email</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => { setEmail(e.target.value); setMsg(""); setIsError(false); }}
            placeholder="you@example.com" disabled={loading} required
            style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", margin: "6px 0 16px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 15 }} />
          <label htmlFor="password" style={{ fontSize: 13, fontWeight: 600 }}>Password</label>
          <div style={{ position: "relative", margin: "6px 0 8px" }}>
            <input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password}
              onChange={(e) => { setPassword(e.target.value); setMsg(""); setIsError(false); }}
              placeholder="••••••••" disabled={loading} required
              style={{ width: "100%", boxSizing: "border-box", padding: "12px 44px 12px 14px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 15 }} />
            <button type="button" onClick={() => setShowPassword((v) => !v)}
              style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: 0, cursor: "pointer", fontSize: 13, color: "#64748b", fontWeight: 600 }}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <div style={{ textAlign: "right", marginBottom: 16 }}>
            <Link href="/forgot-password" style={{ fontSize: 13, color: "#0f172a", fontWeight: 700, textDecoration: "none" }}>Forgot password?</Link>
          </div>
          <button type="submit" disabled={loading || !email.trim() || !password}
            style={{ width: "100%", padding: 14, background: loading || !email.trim() || !password ? "#94a3b8" : "#0f172a", color: "#fff", border: 0, borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer" }}>
            {loading ? "⏳ Signing in..." : "Sign In →"}
          </button>
          {msg && <p role="alert" style={{ textAlign: "center", marginTop: 14, fontWeight: 600, fontSize: 14, color: isError ? "#dc2626" : "#16a34a" }}>{msg}</p>}
        </form>
        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "#64748b" }}>
          No account? <Link href="/register" style={{ color: "#0f172a", fontWeight: 700, textDecoration: "none" }}>Create one — Free 5GB</Link>
        </p>
        <p style={{ textAlign: "center", marginTop: 8, fontSize: 12, color: "#94a3b8" }}>FREE: 5GB storage • 1GB per video • 10% NGN / 15% USD commission</p>
      </div>
    </div>
  );
}