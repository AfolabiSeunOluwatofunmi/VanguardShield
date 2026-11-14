"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function AdminContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = sp.get("tab") || "overview";
  const [me, setMe] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { let cancelled = false; const timer = setTimeout(() => { if (!cancelled) setLoading(false); }, 5000); Promise.all([ fetch("/api/me").then(r => r.json()).then(d => { if (!cancelled) setMe(d.user); }).catch(() => {}), fetch("/api/admin/stats").then(r => r.json()).then(d => { if (!cancelled) setStats(d); }).catch(() => { if (!cancelled) setStats({ totalUsers: 0, totalSales: 0, revenue: 0, pendingPayouts: 0 }); }) ]).finally(() => { if (!cancelled) setLoading(false); clearTimeout(timer); }); return () => { cancelled = true; clearTimeout(timer); }; }, []);

  const setTab = (t: string) => router.push(`/admin?tab=${t}`);

  if (loading) return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-zinc-400">Loading admin...</div>;
  if (!me) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-black text-white">Login as Admin</h1><Link href="/login" className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Login</Link></div>;
  if (me.role !== "ADMIN" && me.email !== "timmygilded222@gmail.com") {
    return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-black text-white">Access Denied</h1><p className="mt-2 text-zinc-400">Only Admin can view this page. Your role: {me.role}</p><Link href="/dashboard" className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Go to Dashboard</Link></div>;
  }

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "products", label: "Products" },
    { id: "payouts", label: "Payouts" },
    { id: "ads", label: "Ads" },
    { id: "tickets", label: "Tickets" },
    { id: "users", label: "Users" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-black text-white">Admin Dashboard 👑</h1>
      <p className="text-zinc-400">Welcome, {me.name} • You control VanguardShield</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-full px-4 py-2 text-sm font-bold ${tab === t.id ? "bg-amber-400 text-black" : "bg-white/5 text-zinc-300 border border-white/10"}`}>{t.label}</button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Total Users</p><p className="mt-1 text-2xl font-black text-white">{stats?.totalUsers ?? stats?.users ?? "—"}</p></div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Total Sales</p><p className="mt-1 text-2xl font-black text-white">{stats?.totalSales ?? stats?.sales ?? "—"}</p></div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Revenue (10%)</p><p className="mt-1 text-2xl font-black text-green-400">NGN {(stats?.revenue ?? stats?.totalRevenue ?? 0).toLocaleString()}</p></div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Pending Payouts</p><p className="mt-1 text-2xl font-black text-amber-300">{stats?.pendingPayouts ?? "—"}</p></div>
          <div className="mt-2 rounded-3xl border border-white/10 bg-white/5 p-5 sm:col-span-4"><p className="text-sm text-zinc-400">Admin API: <code className="text-amber-300">GET /api/admin/stats</code> — If stats show —, your Admin API needs your real data. Check terminal for /api/admin/stats error.</p><p className="mt-2 text-sm text-zinc-400">Quick links: <Link href="/dashboard" className="text-amber-300 underline">Creator Dashboard</Link> • <Link href="/marketplace" className="text-amber-300 underline">Marketplace</Link> • <Link href="/pricing" className="text-amber-300 underline">Pricing</Link></p></div>
        </div>
      )}

      {tab !== "overview" && (
        <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-xl font-black text-white capitalize">{tab} Management</h2>
          <p className="mt-2 text-sm text-zinc-400">This tab is ready. Connect it to <code className="text-amber-300">/api/admin/{tab}</code> in Phase 2. For now, use Overview + Dashboard + Payouts pages to manage manually.</p>
          <p className="mt-2 text-sm text-zinc-400">To approve a payout: Go to <Link href="/dashboard/payouts" className="text-amber-300 underline">Payouts</Link>, check bank details, then pay via your bank / Paystack Transfer and mark as Paid in DB.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="font-bold text-white">What to do here (Phase 1)</p><p className="mt-1 text-sm text-zinc-400">{tab === "products" ? "Review new PUBLISHED products. Hide spam by setting status to DRAFT in DB." : tab === "payouts" ? "Check PayoutRequests, verify bank, pay, mark PAID." : tab === "ads" ? "Check Ads, pause spam ads." : tab === "tickets" ? "Reply to Support Tickets via email." : "Check Users, change plan manually in DB if needed."}</p></div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="font-bold text-white">Direct Links</p><p className="mt-1 text-sm text-zinc-400"><Link href="/marketplace" className="text-amber-300 underline">Marketplace</Link> • <Link href="/dashboard/payouts" className="text-amber-300 underline">Payouts</Link> • <Link href="/support" className="text-amber-300 underline">Support</Link></p></div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() { return <Suspense><AdminContent /></Suspense>; }
