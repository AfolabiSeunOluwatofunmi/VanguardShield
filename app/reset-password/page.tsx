"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
function ResetContent() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const submit = async (e: any) => { e.preventDefault(); const r = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) }); const d = await r.json(); setMsg(d.ok ? "Password reset! Go to Login." : (d.error || "Failed")); };
  return (<div className="mx-auto max-w-md px-4 py-16"><h1 className="text-2xl font-black text-white">Reset Password</h1><form onSubmit={submit} className="mt-4 space-y-3"><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="New password (min 6)" className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white" /><button className="w-full rounded-full bg-amber-400 py-3 font-black text-black">Reset Password</button></form>{msg && <p className="mt-3 text-zinc-300">{msg}</p>}</div>);
}
export default function ResetPage() { return (<Suspense><ResetContent /></Suspense>); }
