import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import { formatNGN } from "@/lib/format";
import BuyButtons from "./BuyButtons";
export const dynamic = "force-dynamic";
export default async function ProductPage({ params }: { params: { id: string } }) {
  const p = await prisma.product.findUnique({ where: { id: params.id }, include: { creator: { select: { id: true, name: true, avatarUrl: true, bio: true } } } });
  if (!p || p.status !== "PUBLISHED") return notFound();
  const user = await getCurrentUser().catch(() => null);
  const owned = user ? await prisma.orderItem.findFirst({ where: { productId: p.id, order: { buyerId: user.id, status: "PAID" } } }) : null;
  const related = await prisma.product.findMany({ where: { status: "PUBLISHED", category: p.category, id: { not: p.id } }, take: 4, include: { creator: { select: { name: true, avatarUrl: true } } } });
  const isOwn = user?.id === p.creatorId;
  return (
    <div className="min-h-screen bg-black text-white"><Navbar />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link href="/marketplace" className="text-sm text-zinc-400 hover:text-yellow-400">← Back to Marketplace</Link>
        <div className="mt-5 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3"><div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">{p.thumbnailUrl ? <img src={p.thumbnailUrl} alt={p.title} className="aspect-[16/10] w-full object-cover" /> : <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-800 to-black"><span className="text-6xl font-black text-yellow-500/80">{p.title.slice(0,1).toUpperCase()}</span><span className="text-xs uppercase tracking-widest text-zinc-500">{p.category}</span></div>}</div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h3 className="text-xs font-bold uppercase tracking-widest text-yellow-400">About this product</h3><p className="mt-2 text-[15px] leading-relaxed text-zinc-300">{p.description || "Premium digital product with instant delivery after purchase."}</p><div className="mt-4 flex flex-wrap gap-2">{["Instant delivery", "Secure checkout", "Lifetime access"].map((t) => <span key={t} className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-xs text-zinc-300">{t}</span>)}</div></div>
          </div>
          <div className="lg:col-span-2"><div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 lg:sticky lg:top-24">
            <div className="flex items-center gap-2"><span className="rounded-full bg-yellow-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-yellow-400">{p.category}</span><span className="text-xs text-zinc-500">{p.salesCount} sold</span></div>
            <h1 className="mt-3 text-2xl font-black leading-tight tracking-tight sm:text-3xl">{p.title}</h1>
            <div className="mt-4 flex items-center gap-3 border-y border-white/5 py-4"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-500 text-sm font-black text-black">{p.creator.name[0].toUpperCase()}</span><div><p className="text-sm font-bold">{p.creator.name}</p><p className="text-xs text-zinc-500">Verified creator</p></div></div>
            <div className="mt-4 flex items-end gap-2"><span className="text-4xl font-black tracking-tight">{formatNGN(p.priceNGN)}</span><span className="pb-1 text-xs text-zinc-500">One-time payment</span></div>
            <p className="mt-1 text-xs text-zinc-500">Creator earns 90% • Platform fee 10%</p>
            <div className="mt-5"><BuyButtons productId={p.id} isOwn={isOwn} owned={!!owned} loggedIn={!!user} /></div>
            {owned && <p className="mt-3 rounded-xl bg-green-500/10 p-3 text-sm text-green-400">You own this product. Go to Dashboard → My Purchases to access it.</p>}
            <div className="mt-5 space-y-2 text-xs text-zinc-400"><p>✓ Instant access after payment</p><p>✓ Secure payment via Paystack</p><p>✓ Card, transfer & bank payment supported</p></div>
          </div></div>
        </div>
        {related.length > 0 && <div className="mt-12"><h2 className="text-xl font-bold tracking-tight">You may also like</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{related.map((r: any) => <ProductCard key={r.id} p={r} />)}</div></div>}
      </div>
    </div>
  );
}