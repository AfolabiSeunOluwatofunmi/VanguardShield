"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"error" | "info" | "success">("info");
  const [loading, setLoading] = useState(false);

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) { setMsgType("error"); setMsg("Name must be at least 2 characters."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setMsgType("error"); setMsg("Enter a valid email."); return; }
    if (password.length < 6) { setMsgType("error"); setMsg("Password must be at least 6 characters."); return; }

    setLoading(true);
    setMsgType("info");
    setMsg("Creating account...");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsgType("error"); setMsg(data?.error || `Registration failed (${res.status}).`); setLoading(false); return; }
      if (!data?.token) { setMsgType("error"); setMsg("Server did not return a token. Try logging in."); setLoading(false); return; }
      localStorage.setItem("token", data.token);
      document.cookie = `vanguard_token=${data.token}; path=/; max-age=${8 * 60 * 60}; SameSite=Lax`;
      setMsgType("success");
      setMsg("Account created! Redirecting...");
      router.push("/dashboard/upload");
      router.refresh();
    } catch {
      setMsgType("error");
      setMsg("Cannot reach server. Is 'npm run dev' running?");
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box", padding: 12, margin: "6px 0 14px",
    border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14,
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "system-ui" }}>
      <div style={{ width: "100%", maxWidth: 420, background: "#fff", borderRadius: 16, padding: 32 }}>
        <h1 style={{ textAlign: "center", margin: 0 }}>🛡️ VanguardShield</h1>
        <p style={{ textAlign: "center", color: "#64748b", margin: "8px 0 24px" }}>Create Creator Account — Free 5GB</p>
        <form onSubmit={onRegister}>
          <label style={{ fontSize: 13, fontWeight: 600 }}>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Timmy Creator" autoComplete="name" style={inputStyle} />
          <label style={{ fontSize: 13, fontWeight: 600 }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" autoComplete="email" style={inputStyle} />
          <label style={{ fontSize: 13, fontWeight: 600 }}>Password (min 6)</label>
          <div style={{ display: "flex", gap: 8, margin: "6px 0 16px" }}>
            <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" autoComplete="new-password" style={{ flex: 1, padding: 12, border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14 }} />
            <button type="button" onClick={() => setShowPw(!showPw)} style={{ padding: "0 12px", border: "1px solid #e2e8f0", borderRadius: 10, background: "#f8fafc", cursor: "pointer" }}>{showPw ? "Hide" : "Show"}</button>
          </div>
          <button disabled={loading} style={{ width: "100%", padding: 14, background: loading ? "#64748b" : "#0f172a", color: "#fff", border: 0, borderRadius: 10, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer" }}>
            {loading ? "Creating..." : "Create Account →"}
          </button>
          {msg && <p style={{ textAlign: "center", marginTop: 12, fontWeight: 600, fontSize: 14, color: msgType === "error" ? "#dc2626" : msgType === "success" ? "#16a34a" : "#64748b" }}>{msg}</p>}
        </form>
        <p style={{ textAlign: "center", marginTop: 16, fontSize: 14 }}>Already have account? <a href="/login" style={{ fontWeight: 700, color: "#0f172a" }}>Login</a></p>
      </div>
    </div>
  );
}