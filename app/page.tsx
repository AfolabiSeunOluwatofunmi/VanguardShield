import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";
import Navbar from "@/components/Navbar";
export const dynamic = "force-dynamic";
export default async function Home() {
  const featured = await prisma.product.findMany({ where: { status: "PUBLISHED" }, orderBy: { salesCount: "desc" }, take: 8, include: { creator: { select: { name: true, avatarUrl: true } } } });
  const totalCreators = await prisma.user.count();
  const totalProducts = await prisma.product.count({ where: { status: "PUBLISHED" } });
  const cats = [{ n: "EBOOK", d: "Guides, playbooks & manuals", grad: "from-blue-500/20 to-blue-600/5", icon: "BOOK" }, { n: "COURSE", d: "Step-by-step video courses", grad: "from-violet-500/20 to-violet-600/5", icon: "COURSE" }, { n: "TEMPLATE", d: "Design & business templates", grad: "from-pink-500/20 to-pink-600/5", icon: "TEMPLATE" }, { n: "SOFTWARE", d: "Tools, scripts & apps", grad: "from-cyan-500/20 to-cyan-600/5", icon: "CODE" }, { n: "MUSIC", d: "Beats, samples & audio", grad: "from-orange-500/20 to-orange-600/5", icon: "AUDIO" }, { n: "ART", d: "Illustrations & digital art", grad: "from-emerald-500/20 to-emerald-600/5", icon: "ART" }];
  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(234,179,8,0.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 text-center sm:px-6 md:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-yellow-300"><span className="h-2 w-2 rounded-full bg-green-400" /> Trusted by creators worldwide</span>
          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">Turn your knowledge<br />into <span className="bg-gradient-to-r from-yellow-300 to-yellow-500 bg-clip-text text-transparent">income.</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">Sell ebooks, courses, templates and digital products to a global audience. Instant checkout. Keep 90% of every sale.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/marketplace" className="rounded-full bg-yellow-500 px-7 py-3.5 text-sm font-bold text-black shadow-[0_8px_30px_rgba(234,179,8,0.4)] transition hover:bg-yellow-400">Explore Marketplace</Link>
            <Link href="/register" className="rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition hover:border-yellow-500/50 hover:bg-white/10">Start Selling — Free</Link>
          </div>
          <div className="mx-auto mt-12 grid max-w-2xl grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03] py-5 backdrop-blur"><div><div className="text-2xl font-black">{totalProducts}+</div><div className="text-xs text-zinc-500">Products</div></div><div><div className="text-2xl font-black">{totalCreators}+</div><div className="text-xs text-zinc-500">Creators</div></div><div><div className="text-2xl font-black text-yellow-400">90%</div><div className="text-xs text-zinc-500">Creator Payout</div></div></div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-yellow-400">Categories</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Find what you need</h2></div><Link href="/marketplace" className="text-sm font-medium text-zinc-400 hover:text-yellow-400">View all →</Link></div>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {cats.map((c) => (<Link key={c.n} href={`/marketplace?category=${c.n}`} className={`group rounded-2xl border border-white/10 bg-gradient-to-b ${c.grad} p-4 transition hover:border-yellow-500/40`}><div className="text-[11px] font-black tracking-widest text-zinc-300 group-hover:text-yellow-300">{c.icon}</div><div className="mt-3 font-bold">{c.n}</div><div className="mt-1 text-xs leading-relaxed text-zinc-400">{c.d}</div></Link>))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-yellow-400">Trending</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Bestsellers this week</h2></div><Link href="/marketplace?sort=popular" className="text-sm font-medium text-zinc-400 hover:text-yellow-400">View all →</Link></div>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.length ? featured.map((p: any) => <ProductCard key={p.id} p={p} />) : <div className="col-span-4 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center"><p className="text-lg font-bold">No products yet</p><p className="mt-1 text-sm text-zinc-400">Be the first creator to publish on VanguardShield.</p><Link href="/register" className="mt-4 inline-block rounded-full bg-yellow-500 px-6 py-2.5 text-sm font-bold text-black">Become a Creator</Link></div>}</div>
      </section>
      <section className="border-t border-white/10 bg-zinc-950"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3"><div><div className="text-xs font-black tracking-widest text-yellow-400">01 — CREATE</div><h3 className="mt-2 font-bold">Upload in minutes</h3><p className="mt-1 text-sm leading-relaxed text-zinc-400">Upload your file, set a price, publish. No code, no store setup.</p></div><div><div className="text-xs font-black tracking-widest text-yellow-400">02 — SELL</div><h3 className="mt-2 font-bold">Checkout that converts</h3><p className="mt-1 text-sm leading-relaxed text-zinc-400">Card, bank transfer & more via secure Paystack checkout.</p></div><div><div className="text-xs font-black tracking-widest text-yellow-400">03 — GET PAID</div><h3 className="mt-2 font-bold">90% is yours</h3><p className="mt-1 text-sm leading-relaxed text-zinc-400">Request a payout from ₦10,000. Fast, transparent, no hidden fees.</p></div></div></section>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-zinc-500">© 2026 VanguardShield. Built for creators everywhere.</footer>
    </div>
  );
}