"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
function MarketplaceInner() {
  const sp = useSearchParams();
  const [products, setProducts] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState(sp.get("category") || "ALL");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  useEffect(() => { setCategory(sp.get("category") || "ALL"); }, [sp]);
  useEffect(() => { setLoading(true); fetch(`/api/products?q=${encodeURIComponent(q)}&category=${category}&sort=${sort}`).then((r) => r.json()).then((d) => { setProducts(d.products || []); setLoading(false); }); }, [q, category, sort]);
  const cats = ["ALL", "EBOOK", "COURSE", "TEMPLATE", "SOFTWARE", "MUSIC", "ART", "OTHER"];
  return (
    <div className="min-h-screen bg-black text-white"><Navbar />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-widest text-yellow-400">Marketplace</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Premium digital products,<br />from independent creators.</h1><p className="mt-3 text-[15px] leading-relaxed text-zinc-400">Ebooks, courses, templates, software and more — curated for quality, delivered instantly after purchase.</p></div>
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-3 backdrop-blur sm:p-4">
          <div className="flex flex-col gap-3 md:flex-row"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, creators, topics..." className="flex-1 rounded-xl border border-white/10 bg-black/60 px-4 py-3 text-sm outline-none placeholder:text-zinc-500 focus:border-yellow-500/60" /><select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-white/10 bg-black/60 px-4 py-3 text-sm outline-none"><option value="newest">Sort: Newest</option><option value="popular">Sort: Most Popular</option><option value="price-low">Sort: Price — Low to High</option><option value="price-high">Sort: Price — High to Low</option></select></div>
          <div className="mt-3 flex flex-wrap gap-2">{cats.map((c) => (<button key={c} onClick={() => setCategory(c)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${category === c ? "bg-yellow-500 text-black shadow-[0_4px_16px_rgba(234,179,8,0.35)]" : "border border-white/10 bg-black/40 text-zinc-300 hover:border-yellow-500/40 hover:text-white"}`}>{c === "ALL" ? "All Products" : c}</button>))}</div>
        </div>
        <div className="mt-6 flex items-center justify-between text-sm text-zinc-500"><span>{loading ? "Loading..." : `${products.length} product${products.length === 1 ? "" : "s"} found`}</span><span className="hidden sm:block">Secure checkout • Instant delivery</span></div>
        {loading ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1,2,3,4,5,6,7,8].map((i) => <div key={i} className="h-[320px] animate-pulse rounded-2xl border border-white/10 bg-zinc-900/60" />)}</div> : products.length === 0 ? <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center"><p className="text-lg font-bold">No products found</p><p className="mt-1 text-sm text-zinc-400">Try a different search term or category.</p><button onClick={() => { setQ(""); setCategory("ALL"); }} className="mt-4 rounded-full bg-yellow-500 px-5 py-2 text-sm font-bold text-black">Clear filters</button></div> : <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
      </div>
    </div>
  );
}
export default function Marketplace() { return <Suspense><MarketplaceInner /></Suspense>; }