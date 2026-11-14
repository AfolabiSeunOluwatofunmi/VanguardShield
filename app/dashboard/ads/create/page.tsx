"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";

type P = { id: string; title: string; category: string; priceNGN: number };

export default function CreateAd() {
  const router = useRouter();
  const [products, setProducts] = useState<P[]>([]);
  const [plan, setPlan] = useState("FREE");
  const [productId, setProductId] = useState("");
  const [budget, setBudget] = useState(10000);
  const [days, setDays] = useState(7);
  const [target, setTarget] = useState("ALL");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const me = await fetch("/api/me").then(r => r.json()).catch(() => ({}));
      setPlan(me?.user?.plan || "FREE");
      const d = await fetch("/api/products?mine=1").then(r => r.json()).catch(() => ({ products: [] }));
      setProducts(d.products || []);
      if (d.products?.[0]) setProductId(d.products[0].id);
    })();
  }, []);

  const create = async () => {
    if (!productId) return alert("Select a product");
    setSaving(true);
    const res = await fetch("/api/ads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, budgetNGN: budget, days, targetCategory: target }) });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Failed to create ad");
    else router.push("/dashboard/ads");
    setSaving(false);
  };

  if (plan === "FREE") return <div className="min-h-screen bg-[#0a0a0a] text-white"><Navbar /><p className="py-20 text-center">Upgrade to Pro to run ads. <a href="/pricing" className="text-yellow-400 font-bold">See Pricing →</a></p></div>;

  const daily = Math.round(budget / days);
  const estViews = Math.round(budget / 20); // ~₦20 per view estimate

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white"><Navbar />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-3xl font-black">Create Ad</h1>
        <p className="text-sm text-zinc-400 mt-1">{plan === "PREMIUM" ? "⭐ Premium: Boosted placement + priority approval" : "Pro: Standard placement"}</p>

        <div className="mt-8 space-y-6 rounded-3xl border border-white/10 bg-zinc-900/60 p-6">
          <div><label className="text-xs text-zinc-400">1. Choose product to promote</label>
            <select value={productId} onChange={e => setProductId(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3 text-sm">
              {products.map(p => <option key={p.id} value={p.id}>{p.title} — ₦{p.priceNGN.toLocaleString()} • {p.category}</option>)}
            </select>
            {products.length === 0 && <p className="mt-2 text-xs text-amber-400">No products yet. <a href="/dashboard/upload" className="underline">Upload one first →</a></p>}
          </div>

          <div><label className="text-xs text-zinc-400">2. Target audience (category)</label>
            <select value={target} onChange={e => setTarget(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3 text-sm">
              {["ALL", "EBOOK", "COURSE", "TEMPLATE", "SOFTWARE", "VIDEO", "AUDIO", "OTHER"].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div><label className="text-xs text-zinc-400">3. Budget (total) — ₦{budget.toLocaleString()}</label>
            <input type="range" min={5000} max={200000} step={5000} value={budget} onChange={e => setBudget(Number(e.target.value))} className="mt-3 w-full accent-yellow-500" />
            <div className="flex justify-between text-xs text-zinc-500"><span>₦5,000</span><span>₦200,000</span></div>
          </div>

          <div><label className="text-xs text-zinc-400">4. Duration</label>
            <div className="mt-2 flex gap-2">{[3, 7, 14, 30].map(d => <button key={d} onClick={() => setDays(d)} className={`rounded-full px-5 py-2.5 text-sm font-bold ${days === d ? "bg-yellow-500 text-black" : "border border-white/15 bg-white/5"}`}>{d} days</button>)}</div>
          </div>

          {/* Preview */}
          <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-5">
            <p className="text-xs font-bold tracking-widest text-yellow-400">PREVIEW • SPONSORED</p>
            <p className="mt-2 font-bold">{products.find(p => p.id === productId)?.title || "Your product"}</p>
            <p className="mt-1 text-sm text-zinc-400">Daily spend: <span className="text-white font-bold">₦{daily.toLocaleString()}/day</span> • Est. views: <span className="text-white font-bold">~{estViews.toLocaleString()}</span> • Target: {target}</p>
            {plan === "PREMIUM" && <p className="mt-1 text-xs text-yellow-300">⭐ Premium boost: appears at top of Marketplace</p>}
          </div>

          <button onClick={create} disabled={saving || !productId} className="w-full rounded-full bg-yellow-500 py-4 text-sm font-black text-black disabled:opacity-60">
            {saving ? "Creating..." : `Pay ₦${budget.toLocaleString()} & Launch Ad`}
          </button>
          <p className="text-center text-xs text-zinc-500">You will be redirected to Paystack to pay. Ad goes live after payment.</p>
        </div>
      </div>
    </div>
  );
}