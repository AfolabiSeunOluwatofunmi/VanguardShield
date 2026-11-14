"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
export default function ProductDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [cartLoading, setCartLoading] = useState(false);
  useEffect(() => {
    if (!id) return;
    fetch(`/api/products/${id}`).then(r => r.json()).then(d => { setProduct(d.product || d || null); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);
  const addToCart = async () => {
    setMsg(""); setCartLoading(true);
    const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: id }) });
    const d = await res.json();
    if (!res.ok) { setMsg(d.error || "Login to add to cart."); setCartLoading(false); return; }
    setMsg("Added to cart."); setCartLoading(false);
  };
  if (loading) return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-zinc-400">Loading product...</div>;
  if (!product || !product.id) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-black text-white">Product not found</h1><p className="mt-2 text-zinc-400">This product may have been removed or is still in Draft.</p><Link href="/marketplace" className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Back to Marketplace</Link></div>;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/marketplace" className="text-sm font-bold text-zinc-400 hover:text-white">Back to Marketplace</Link>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div>
          {product.thumbnailUrl ? <img src={product.thumbnailUrl} alt={product.title} className="aspect-video w-full rounded-3xl border border-white/10 object-cover" /> : <div className="flex aspect-video w-full items-center justify-center rounded-3xl border border-white/10 bg-white/5 text-6xl">Video</div>}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-zinc-300">{product.category}</span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-zinc-300">{product.fileType || "VIDEO"}</span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-zinc-300">{product.salesCount || 0} sales</span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-zinc-300">Rating {product.avgRating || 0} ({product.reviewCount || 0} reviews)</span>
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-black text-white">{product.title}</h1>
          <p className="mt-2 text-sm text-zinc-400">By <span className="font-bold text-amber-300">{product.creator?.name || "VanguardShield Creator"}</span> - {product.creator?.plan || "PRO"} Creator</p>
          <p className="mt-4 text-zinc-300">{product.description}</p>
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-5">
            <p className="text-3xl font-black text-amber-300">NGN {product.priceNGN?.toLocaleString()}</p>
            <p className="mt-1 text-xs text-zinc-400">You keep it forever - Instant download after payment - Secure watch</p>
            {msg && <p className="mt-3 rounded-xl bg-amber-400/10 p-3 text-sm font-bold text-amber-200">{msg}</p>}
            <div className="mt-4 grid gap-3">
              <button onClick={addToCart} disabled={cartLoading} className="w-full rounded-full border border-white/20 py-3 font-black text-white disabled:opacity-50">{cartLoading ? "Adding..." : "Add to Cart"}</button>
              <Link href="/cart" className="block w-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 py-3 text-center font-black text-black">Buy Now - Go to Cart</Link>
              <Link href="/cart" className="text-center text-sm font-bold text-amber-300 underline">View Cart</Link>
            </div>
            <p className="mt-3 text-center text-[11px] text-zinc-500">Pay with Paystack - Card / Transfer / Bank - 24h Refund if file missing</p>
          </div>
        </div>
      </div>
    </div>
  );
}