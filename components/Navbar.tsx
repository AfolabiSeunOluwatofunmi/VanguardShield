"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NotificationsBell from "./NotificationsBell";
export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [showMenu, setShowMenu] = useState(false);
  const router = useRouter();
  useEffect(() => { fetch("/api/me").then(r => r.json()).then(d => setUser(d.user)).catch(() => {}); }, []);
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }).catch(() => {}); setUser(null); setShowMenu(false); router.push("/login"); router.refresh(); };
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0B12]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 text-lg font-black text-black">V</span><span className="leading-none"><span className="block text-[17px] font-black text-white">VanguardShield</span><span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">Premium Marketplace</span></span></Link>
        <nav className="hidden items-center gap-1 text-[13px] font-semibold md:flex"><Link href="/" className="rounded-full px-3 py-2 text-zinc-300 hover:text-white">Home</Link><Link href="/marketplace" className="rounded-full px-3 py-2 text-zinc-300 hover:text-white">Marketplace</Link><Link href="/pricing" className="rounded-full bg-amber-400/10 px-3 py-2 font-bold text-amber-300">Pricing</Link><Link href="/support" className="rounded-full bg-white/5 px-3 py-2 font-bold text-white">Support AI</Link><Link href="/cart" className="rounded-full px-3 py-2 text-zinc-300 hover:text-white">Cart</Link><Link href="/dashboard" className="rounded-full px-3 py-2 text-zinc-300 hover:text-white">Dashboard</Link></nav>
        <div className="flex items-center gap-2"><NotificationsBell />
          {user ? (<div className="relative"><button onClick={() => setShowMenu(!showMenu)} className="flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-black text-black">Hi, {user.name?.split(" ")[0] || "User"} <span className="text-[10px]">?</span></button>{showMenu && (<div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#12121C] shadow-2xl"><div className="border-b border-white/10 px-4 py-3"><p className="text-sm font-black text-white">{user.name}</p><p className="text-xs text-zinc-400">{user.email}</p><p className="mt-1 inline-block rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-black text-amber-300">{user.plan || "FREE"} PLAN</p></div><Link href="/dashboard" onClick={() => setShowMenu(false)} className="block px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">My Dashboard</Link><Link href="/pricing" onClick={() => setShowMenu(false)} className="block px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">Upgrade Plan</Link><Link href="/support" onClick={() => setShowMenu(false)} className="block px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">Support AI</Link><button onClick={logout} className="block w-full px-4 py-3 text-left text-sm font-black text-red-400 hover:bg-red-400/10">Logout</button></div>)}</div>) : (<><Link href="/login" className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-bold text-white">Login</Link><Link href="/register" className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-black text-black">Sign Up Free</Link></>)}
        </div>
        <nav className="flex w-full items-center gap-1 overflow-x-auto text-[13px] font-semibold md:hidden"><Link href="/" className="whitespace-nowrap rounded-full px-3 py-2 text-zinc-300">Home</Link><Link href="/marketplace" className="whitespace-nowrap rounded-full px-3 py-2 text-zinc-300">Marketplace</Link><Link href="/pricing" className="whitespace-nowrap rounded-full px-3 py-2 font-bold text-amber-300">Pricing</Link><Link href="/support" className="whitespace-nowrap rounded-full px-3 py-2 font-bold text-white">Support AI</Link><Link href="/dashboard" className="whitespace-nowrap rounded-full px-3 py-2 text-zinc-300">Dashboard</Link>{user && <button onClick={logout} className="whitespace-nowrap rounded-full bg-red-500/15 px-3 py-2 font-bold text-red-300">Logout</button>}</nav>
      </div>
    </header>
  );
}
