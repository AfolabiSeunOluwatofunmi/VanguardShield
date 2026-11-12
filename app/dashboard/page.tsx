import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import { formatNGN } from "@/lib/format";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) redirect("/login");
  const myProducts = await prisma.product.findMany({ where: { creatorId: user.id }, orderBy: { createdAt: "desc" } });
  const purchases = await prisma.orderItem.findMany({ where: { order: { buyerId: user.id, status: "PAID" } }, include: { product: true, order: true }, orderBy: { createdAt: "desc" }, take: 10 });
  const sales = await prisma.orderItem.findMany({ where: { product: { creatorId: user.id }, order: { status: "PAID" } }, include: { product: true, order: true } });
  const gross = sales.reduce((s, i) => s + i.priceNGN, 0);
  const earnings = sales.reduce((s, i) => s + i.creatorEarnsNGN, 0);
  const payouts = await (prisma as any).payoutRequest?.findMany({ where: { creatorId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }).catch(() => []) || [];
  const paidOut = payouts.filter((p: any) => p.status === "PAID" || p.status === "APPROVED").reduce((s: number, p: any) => s + (p.amountNGN), 0);
  const balance = Math.max(0, earnings - paidOut);
  return (
    <div className="min-h-screen bg-black text-white"><Navbar />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-yellow-400">Dashboard</p><h1 className="mt-1 text-3xl font-black tracking-tight">Welcome back, {user.name.split(" ")[0]}</h1><p className="mt-1 text-sm text-zinc-400">Manage your products, sales and payouts.</p></div><Link href="/dashboard/upload" className="rounded-full bg-yellow-500 px-6 py-3 text-sm font-bold text-black shadow-[0_8px_30px_rgba(234,179,8,0.35)] hover:bg-yellow-400">+ Upload Product</Link></div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Available Balance</p><p className="mt-2 text-3xl font-black text-yellow-400">{formatNGN(balance)}</p><p className="mt-1 text-xs text-zinc-500">Min payout {formatNGN(10000)}</p>{balance >= 10000 ? <Link href="/dashboard/payouts" className="mt-3 inline-block rounded-full bg-yellow-500 px-4 py-2 text-xs font-bold text-black">Request Payout</Link> : <p className="mt-3 text-xs text-zinc-500">Reach {formatNGN(10000)} to withdraw</p>}</div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Total Earnings (90%)</p><p className="mt-2 text-3xl font-black">{formatNGN(earnings)}</p><p className="mt-1 text-xs text-zinc-500">{sales.length} sales • Gross {formatNGN(gross)}</p></div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">My Products</p><p className="mt-2 text-3xl font-black">{myProducts.length}</p><p className="mt-1 text-xs text-zinc-500">{myProducts.filter((p) => p.status === "PUBLISHED").length} published</p></div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">My Purchases</p><p className="mt-2 text-3xl font-black">{purchases.length}</p><p className="mt-1 text-xs text-zinc-500">Products you own</p></div>
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><div className="flex items-center justify-between"><h2 className="font-bold">My Products</h2><Link href="/dashboard/upload" className="text-sm text-yellow-400 hover:text-yellow-300">+ New</Link></div>{myProducts.length === 0 ? <p className="mt-4 text-sm text-zinc-400">No products yet. Upload your first product to start earning.</p> : <div className="mt-4 space-y-3">{myProducts.slice(0, 5).map((p) => (<div key={p.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/40 p-3"><div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-lg font-black text-yellow-500">{p.title.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{p.title}</p><p className="text-xs text-zinc-500">{p.category} • {p.salesCount} sold • {formatNGN(p.priceNGN)}</p></div><span className={`rounded-full px-2 py-1 text-[11px] font-bold ${p.status === "PUBLISHED" ? "bg-green-500/15 text-green-400" : "bg-yellow-500/15 text-yellow-400"}`}>{p.status}</span></div>))}</div>}</div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><h2 className="font-bold">My Purchases</h2>{purchases.length === 0 ? <p className="mt-4 text-sm text-zinc-400">No purchases yet. <Link href="/marketplace" className="text-yellow-400">Browse the marketplace</Link></p> : <div className="mt-4 space-y-3">{purchases.map((it: any) => (<div key={it.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/40 p-3"><div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-lg font-black text-yellow-500">{it.product.title.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{it.product.title}</p><p className="text-xs text-zinc-500">Purchased {new Date(it.createdAt).toLocaleDateString()}</p></div><a href={it.product.fileUrl || "#"} target="_blank" className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold hover:border-yellow-500/50">Download</a></div>))}</div>}</div>
        </div>
        <div className="mt-6 rounded-2xl border border-white/10 bg-zinc-900/80 p-5"><div className="flex items-center justify-between"><h2 className="font-bold">Recent Payouts</h2><Link href="/dashboard/payouts" className="text-sm text-yellow-400">View all →</Link></div>{payouts.length === 0 ? <p className="mt-3 text-sm text-zinc-400">No payout requests yet.</p> : <div className="mt-3 space-y-2">{payouts.map((p: any) => (<div key={p.id} className="flex items-center justify-between rounded-xl bg-black/40 px-4 py-3 text-sm"><span>{formatNGN(p.amountNGN)} • {p.bankName || ""} {p.accountNumber || ""}</span><span className="rounded-full bg-white/5 px-2 py-1 text-xs">{p.status}</span></div>))}</div>}</div>
      </div>
    </div>
  );
}