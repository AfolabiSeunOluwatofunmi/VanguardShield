"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
function VerifyContent() {
  const sp = useSearchParams();
  const token = sp.get("token");
  const [msg, setMsg] = useState("Verifying...");
  useEffect(() => {
    if (!token) { setMsg("No token. Go to Dashboard > Verify Now."); return; }
    fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).then(r => r.json()).then(d => setMsg(d.ok ? "Success! Email verified. You can now upload and checkout." : (d.error || "Verify failed"))).catch(() => setMsg("Verify failed. Try again."));
  }, [token]);
  return (<div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-black text-white">Verify Email</h1><p className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-zinc-300">{msg}</p><Link href="/dashboard" className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Go to Dashboard</Link></div>);
}
export default function VerifyEmailPage() { return (<Suspense><VerifyContent /></Suspense>); }
