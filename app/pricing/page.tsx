"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PLANS } from "@/lib/plans";

export default function PricingPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/me").then(r => r.json()).then(d => setUser(d.user)).catch(() => {});
  }, []);

  const upgrade = async (plan: string) => {
    setMsg("");
    if (!user) {
      router.push("/login?next=/pricing");
      return;
    }
    if (user.plan === plan) {
      setMsg(`You are already on ${plan} plan.`);
      return;
    }
    setLoading(plan);
    try {
      const res = await fetch("/api/plans/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Upgrade failed. Try again.");
        setLoading(null);
        return;
      }
      // DEV MODE: Instant upgrade
      if (data.devMode) {
        setMsg(data.message);
        setTimeout(() => router.push("/dashboard?upgraded=1"), 1000);
        return;
      }
      // REAL MODE: Go to Paystack
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setMsg("Upgrade started. Redirecting...");
    } catch {
      setMsg("Network error. Check server is running on localhost:3000 and try again.");
    } finally {
      setLoading(null);
    }
  };

  const plans = [PLANS.FREE, PLANS.PRO, PLANS.PREMIUM];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="text-center">
        <h1 className="text-3xl font-black text-white sm:text-4xl">Pricing</h1>
        <p className="mx-auto mt-2 max-w-xl text-zinc-400">Start free. Upgrade when you want to sell. You keep 90% of every sale. We take 10% only.</p>
        {user && <p className="mt-3 inline-block rounded-full bg-white/5 px-4 py-1.5 text-sm font-bold text-amber-300">Your current plan: {user.plan || "FREE"}</p>}
        {!user && <p className="mt-3 text-sm text-zinc-400"><Link href="/login" className="font-bold text-amber-300 underline">Login</Link> to upgrade, or <Link href="/register" className="font-bold text-amber-300 underline">Create free account</Link> first.</p>}
      </div>

      {msg && <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-center text-sm font-bold text-amber-200">{msg}</div>}

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {plans.map((p: any) => {
          const isCurrent = user?.plan === p.name;
          const isPopular = p.name === "PRO";
          return (
            <div key={p.name} className={`relative rounded-3xl border p-6 ${isPopular ? "border-amber-400 bg-amber-400/5 shadow-2xl shadow-amber-500/10" : "border-white/10 bg-white/5"} ${isCurrent ? "ring-2 ring-green-400" : ""}`}>
              {isPopular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-black text-black">MOST POPULAR</span>}
              {isCurrent && <span className="absolute -top-3 right-4 rounded-full bg-green-400 px-3 py-1 text-[11px] font-black text-black">YOUR PLAN</span>}
              <h2 className="text-xl font-black text-white">{p.name}</h2>
              <p className="mt-1 text-2xl font-black text-amber-300">{p.priceLabel}</p>
              <p className="mt-1 text-sm font-bold text-white">{p.storageLabel}</p>
              <ul className="mt-4 space-y-2 text-sm text-zinc-300">
                {p.features.map((f: string) => <li key={f} className="flex gap-2"><span className="text-green-400">✓</span> {f}</li>)}
              </ul>
              {p.name === "FREE" ? (
                <Link href={user ? "/dashboard" : "/register"} className="mt-6 block rounded-full border border-white/20 py-3 text-center font-black text-white">Start Free</Link>
              ) : (
                <button
                  onClick={() => upgrade(p.name)}
                  disabled={loading === p.name || isCurrent}
                  className="mt-6 w-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 py-3 font-black text-black disabled:opacity-50"
                >
                  {loading === p.name ? "Connecting to Payment..." : isCurrent ? "You Are On This Plan" : p.cta}
                </button>
              )}
              <p className="mt-2 text-center text-[11px] text-zinc-500">{p.name === "FREE" ? "No card needed" : "Pay with Paystack - Card / Transfer / Bank"}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-6 text-center">
        <h3 className="font-black text-white">How Payout Works</h3>
        <p className="mt-2 text-sm text-zinc-400">You sell → Buyer pays → You keep 90% → When balance reaches <b className="text-white">NGN 10,000</b>, request payout to your bank → Paid in 2-5 days.</p>
      </div>
    </div>
  );
}