"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function BuyButtons({ productId, isOwn, owned, loggedIn }: { productId: string; isOwn: boolean; owned: boolean; loggedIn: boolean }) {
  const [loading, setLoading] = useState("");
  const router = useRouter();
  async function buyNow() {
    if (!loggedIn) return router.push("/login");
    setLoading("buy");
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds: [productId] }) });
    const d = await res.json(); setLoading("");
    if (!res.ok) return alert(d.error || "Checkout failed");
    window.location.href = d.authorizationUrl;
  }
  async function addToCart() {
    if (!loggedIn) return router.push("/login");
    setLoading("cart");
    const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) });
    const d = await res.json(); setLoading("");
    if (!res.ok) return alert(d.error || "Failed");
    router.push("/cart");
  }
  if (isOwn) return <p className="rounded-xl bg-white/5 p-4 text-center text-sm text-zinc-400">This is your product</p>;
  if (owned) return <button onClick={() => router.push("/dashboard")} className="w-full rounded-full bg-green-500 py-3.5 text-sm font-bold text-black hover:bg-green-400">Go to My Purchases</button>;
  return (<div className="space-y-2.5"><button onClick={buyNow} disabled={!!loading} className="w-full rounded-full bg-yellow-500 py-3.5 text-sm font-bold text-black shadow-[0_8px_30px_rgba(234,179,8,0.35)] transition hover:bg-yellow-400 disabled:opacity-50">{loading === "buy" ? "Redirecting to Paystack..." : "Buy Now — Instant Access"}</button><button onClick={addToCart} disabled={!!loading} className="w-full rounded-full border border-white/15 bg-white/5 py-3.5 text-sm font-bold text-white transition hover:border-yellow-500/50 disabled:opacity-50">{loading === "cart" ? "Adding..." : "Add to Cart"}</button></div>);
}