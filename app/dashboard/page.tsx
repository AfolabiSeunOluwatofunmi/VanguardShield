"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { getPlan, formatStorage, storagePercentUsed } from "@/lib/plans";

function DashboardContent() {
  const sp = useSearchParams();
  const upgraded = sp.get("upgraded");
  const [me, setMe] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/me").then(r => r.json()).then(d => setMe(d.user)).catch(() => {}),
      fetch("/api/dashboard").then(r => r.json()).then(d => setData(d)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-zinc-400">Loading dashboard...</div>;
  if (!me) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-black text-white">Please login</h1><Link href="/login" className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Login</Link></div>;

  const plan = getPlan(me.plan || "FREE");
  const isCreator = me.plan === "PRO" || me.plan === "PREMIUM";
  const products = data?.products || [];
  const stats = data?.stats || { total: 0, published: 0, totalSales: 0, gross: 0, earnings: 0 };
  const storageUsed = BigInt(me.storageUsed || 0);
  const storagePct = storagePercentUsed(storageUsed, me.plan || "FREE");
  const balance = stats.earnings || 0;

  // ===== BUYER DASHBOARD =====
  if (!isCreator) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        {upgraded && <div className="mb-4 rounded-2xl border border-green-400/30 bg-green-400/10 p-4 text-center font-bold text-green-300">🎉 Upgraded to {me.plan}! You can now sell.</div>}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h1 className="text-3xl font-black text-white">Hi, {me.name?.split(" ")[0]} 👋</h1><p className="text-zinc-400">Buyer Dashboard • <span className="font-bold text-amber-300">{me.plan} Plan</span> • {plan.storageLabel}</p></div>
          <Link href="/marketplace" className="rounded-full bg-white px-4 py-2.5 text-sm font-black text-black">Browse Marketplace</Link>
        </div>

        <div className="mt-6 rounded-3xl border border-amber-400/30 bg-gradient-to-r from-amber-400/15 to-yellow-500/5 p-6">
          <h2 className="text-xl font-black text-white">Want to sell your videos, courses, ebooks?</h2>
          <p className="mt-1 text-sm text-zinc-300">Upgrade to Pro — 50 GB storage, list products, earn 90% of every sale. Premium gives you 1 TB + Featured badge.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/pricing" className="rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Upgrade to Pro — NGN 20,000/mo</Link>
            <Link href="/pricing" className="rounded-full border border-white/20 px-5 py-2.5 font-bold text-white">See Premium — 1 TB</Link>
          </div>
          <p className="mt-2 text-xs text-zinc-400">FREE cannot list products. This is Law #1 — to protect buyers from spam.</p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">My Orders</p><p className="mt-1 text-2xl font-black text-white">{stats.totalSales} purchases</p><Link href="/orders" className="mt-2 inline-block text-sm font-bold text-amber-300 underline">View My Orders →</Link></div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Storage Used</p><p className="mt-1 text-2xl font-black text-white">{formatStorage(storageUsed)} / {plan.storageLabel}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-amber-400" style={{ width: `${storagePct}%` }} /></div><p className="mt-1 text-xs text-zinc-400">{storagePct}% used</p></div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Email</p><p className="mt-1 text-sm font-bold text-white">{me.isVerified ? "✅ Verified" : "⚠️ Not Verified"}</p>{!me.isVerified && <button onClick={async () => { const r = await fetch("/api/auth/resend-verification", { method: "POST" }); const d = await r.json(); if (d.verifyUrl) window.location.href = d.verifyUrl; }} className="mt-2 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-black text-black">Verify Now</button>}</div>
        </div>

        <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6">
          <h3 className="font-black text-white">My Products (You have not listed yet)</h3>
          <p className="mt-1 text-sm text-zinc-400">As a FREE buyer, you cannot list. Upgrade to Pro to upload your first product.</p>
          <Link href="/pricing" className="mt-3 inline-block rounded-full bg-amber-400 px-4 py-2 text-sm font-black text-black">Upgrade to Sell</Link>
        </div>
      </div>
    );
  }

  // ===== CREATOR DASHBOARD =====
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {upgraded && <div className="mb-4 rounded-2xl border border-green-400/30 bg-green-400/10 p-4 text-center font-bold text-green-300">🎉 Welcome to {me.plan}! You can now sell and run ads.</div>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-black text-white">Creator Dashboard 🚀</h1><p className="text-zinc-400">Hi, {me.name?.split(" ")[0]} • <span className="font-bold text-amber-300">{me.plan} Plan</span> • {plan.storageLabel} • {me.isVerified ? "✅ Verified" : "⚠️ Not Verified"}</p></div>
        <div className="flex gap-2"><Link href="/dashboard/products/new" className="rounded-full bg-amber-400 px-4 py-2.5 text-sm font-black text-black">+ New Product</Link><Link href="/dashboard/ads" className="rounded-full border border-white/20 px-4 py-2.5 text-sm font-bold text-white">My Ads</Link></div>
      </div>

      {!me.isVerified && <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-bold text-amber-200">⚠️ Verify your email to publish products and run ads.</p><button onClick={async () => { const r = await fetch("/api/auth/resend-verification", { method: "POST" }); const d = await r.json(); if (d.verifyUrl) window.location.href = d.verifyUrl; }} className="rounded-full bg-amber-400 px-4 py-2 text-sm font-black text-black">Verify Now</button></div>}

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Available Balance</p><p className="mt-1 text-2xl font-black text-green-400">NGN {balance.toLocaleString()}</p><Link href="/dashboard/payouts" className="mt-1 inline-block text-xs font-bold text-amber-300 underline">Request Payout →</Link></div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Total Earnings (90%)</p><p className="mt-1 text-2xl font-black text-white">NGN {balance.toLocaleString()}</p><p className="text-xs text-zinc-400">You keep 90%, we take 10%</p></div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Sales</p><p className="mt-1 text-2xl font-black text-white">{stats.totalSales}</p><p className="text-xs text-zinc-400">{stats.published} published / {stats.total} total</p></div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Storage</p><p className="mt-1 text-lg font-black text-white">{formatStorage(storageUsed)} / {plan.storageLabel}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-amber-400" style={{ width: `${storagePct}%` }} /></div><p className="text-xs text-zinc-400">{storagePct}% used</p></div>
      </div>

      <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between"><h3 className="font-black text-white">My Products</h3><Link href="/dashboard/products/new" className="text-sm font-bold text-amber-300 underline">+ Add New</Link></div>
        {products.length === 0 ? <p className="mt-3 text-sm text-zinc-400">No products yet. Upload your first video, course, or ebook.</p> : <div className="mt-4 space-y-3">{products.map((p: any) => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-4"><div><p className="font-bold text-white">{p.title}</p><p className="text-xs text-zinc-400">{p.category} • NGN {p.priceNGN?.toLocaleString()} • {p.status} • {p.salesCount} sales</p></div><Link href={`/dashboard/edit/${p.id}`} className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-white">Edit</Link></div>)}</div>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return <Suspense><DashboardContent /></Suspense>;
}