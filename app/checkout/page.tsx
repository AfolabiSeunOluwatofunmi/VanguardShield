"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
export default function CheckoutPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [msg, setMsg] = useState("");
  const router = useRouter();
  useEffect(() => { let cancelled = false; const timer = setTimeout(() => { if (!cancelled) setLoading(false); }, 5000); fetch("/api/cart").then(r => r.json()).then(d => { if (!cancelled) { setItems(d.items || d.cart || []); setLoading(false); } }).catch(() => { if (!cancelled) setLoading(false); }); return () => { cancelled = true; clearTimeout(timer); }; }, []);
  const total = items.reduce((sum, it) => sum + (it.product?.priceNGN || it.priceNGN || 0), 0);
  const checkout = async () => {
    setMsg(""); setPaying(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const d = await res.json();
      if (!res.ok) { setMsg(d.error || "Checkout failed. Login first."); setPaying(false); return; }
      if (d.devMode) { setMsg("DEV MODE: Order created. Redirecting to My Orders..."); setTimeout(() => router.push("/orders"), 1000); return; }
      if (d.url) { window.location.href = d.url; return; }
      setMsg("Checkout started. Redirecting...");
    } catch { setMsg("Network error. Is server running?"); }
    setPaying(false);
  };
  if (loading) return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-zinc-400">Loading checkout...</div>;
  if (items.length === 0) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl font-black text-white">Cart is empty</h1><p className="mt-2 text-zinc-400">Add a product first.</p><Link href="/marketplace" className="mt-4 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-black text-black">Browse Marketplace</Link></div>;
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-black text-white">Checkout</h1>
      <p className="mt-1 text-sm text-zinc-400">Review your order, then pay securely with Paystack.</p>
      <div className="mt-6 space-y-3">
        {items.map((it: any) => (
          <div key={it.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4">
            <div><p className="font-bold text-white">{it.product?.title || it.title || "Product"}</p><p className="text-xs text-zinc-400">{it.product?.category || ""} - By {it.product?.creator?.name || "Creator"}</p></div>
            <p className="font-black text-amber-300">NGN {(it.product?.priceNGN || it.priceNGN || 0).toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-5">
        <div className="flex justify-between text-sm text-zinc-300"><span>Subtotal</span><span>NGN {total.toLocaleString()}</span></div>
        <div className="flex justify-between text-sm text-zinc-300"><span>Platform Fee</span><span>NGN 0 (Included)</span></div>
        <div className="mt-3 flex justify-between border-t border-white/10 pt-3"><span className="font-black text-white">Total</span><span className="text-xl font-black text-amber-300">NGN {total.toLocaleString()}</span></div>
        {msg && <p className="mt-3 rounded-xl bg-amber-400/10 p-3 text-sm font-bold text-amber-200">{msg}</p>}
        <button onClick={checkout} disabled={paying} className="mt-4 w-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 py-3.5 font-black text-black disabled:opacity-50">{paying ? "Connecting to Paystack..." : `Pay NGN ${total.toLocaleString()} with Paystack`}</button>
        <p className="mt-2 text-center text-[11px] text-zinc-500">Card / Transfer / Bank - Secure - 24h Refund if file missing - Instant download after payment</p>
        <Link href="/cart" className="mt-2 block text-center text-sm font-bold text-zinc-400 underline">Back to Cart</Link>
      </div>
    </div>
  );
}

