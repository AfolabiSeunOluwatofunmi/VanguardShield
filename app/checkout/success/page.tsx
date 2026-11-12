"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
function SuccessInner() {
  const sp = useSearchParams();
  const ref = sp.get("reference") || "";
  return (<div className="min-h-screen bg-black text-white"><Navbar /><div className="mx-auto max-w-md px-4 py-16 text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/15 text-2xl font-black text-green-400">✓</div><h1 className="mt-5 text-3xl font-black tracking-tight">Payment successful</h1><p className="mt-2 text-sm leading-relaxed text-zinc-400">Your products are now in your library and ready to access.<br />Reference: <span className="font-medium text-yellow-400">{ref}</span></p><div className="mt-7 flex justify-center gap-3"><Link href="/dashboard" className="rounded-full bg-yellow-500 px-6 py-3 text-sm font-bold text-black hover:bg-yellow-400">Go to My Purchases</Link><Link href="/marketplace" className="rounded-full border border-white/15 px-6 py-3 text-sm font-bold hover:border-yellow-500/50">Continue Shopping</Link></div></div></div>);
}
export default function Success() { return <Suspense><SuccessInner /></Suspense>; }