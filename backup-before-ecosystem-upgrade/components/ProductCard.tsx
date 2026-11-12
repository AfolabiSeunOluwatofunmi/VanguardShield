import Link from "next/link";
import { formatNGN } from "@/lib/format";
type P = { id: string; title: string; description: string | null; priceNGN: number; thumbnailUrl: string | null; category: string; salesCount: number; creator: { name: string; avatarUrl: string | null } };
const CAT_COLOR: Record<string, string> = { EBOOK: "bg-blue-500/90", COURSE: "bg-violet-500/90", TEMPLATE: "bg-pink-500/90", SOFTWARE: "bg-cyan-500/90", MUSIC: "bg-orange-500/90", ART: "bg-emerald-500/90" };
export default function ProductCard({ p }: { p: P }) {
  return (
    <Link href={`/product/${p.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/80 transition-all duration-300 hover:-translate-y-1 hover:border-yellow-500/50 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5),0_0_30px_rgba(234,179,8,0.12)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-zinc-800">
        {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black"><span className="text-4xl font-black text-yellow-500/80">{p.title.slice(0, 1).toUpperCase()}</span><span className="text-[11px] uppercase tracking-widest text-zinc-500">{p.category}</span></div>}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white backdrop-blur ${CAT_COLOR[p.category] || "bg-zinc-700/90"}`}>{p.category}</span>
          {p.salesCount > 10 && <span className="rounded-full bg-yellow-500 px-2.5 py-1 text-[11px] font-bold text-black shadow">Bestseller • {p.salesCount}</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[48px] text-[15px] font-bold leading-snug text-white group-hover:text-yellow-300">{p.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-zinc-400">{p.description || "Premium digital product — instant delivery after purchase."}</p>
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-white/5 pt-3">
            <div><div className="text-[11px] uppercase tracking-wide text-zinc-500">Price</div><div className="text-lg font-black text-white">{formatNGN(p.priceNGN)}</div></div>
            <div className="text-right"><div className="text-[11px] uppercase tracking-wide text-zinc-500">Creator</div><div className="max-w-[110px] truncate text-[13px] font-medium text-zinc-300">{p.creator.name}</div></div>
          </div>
        </div>
      </div>
    </Link>
  );
}