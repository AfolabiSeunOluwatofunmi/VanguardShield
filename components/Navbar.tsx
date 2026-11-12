"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [cartCount, setCartCount] = useState(0);
  const path = usePathname();
  useEffect(() => { fetch("/api/me").then((r) => r.json()).then((d) => { setUser(d.user); setCartCount(d.cartCount || 0); }).catch(() => {}); }, []);
  const link = (href: string) => `text-sm font-medium transition ${path === href ? "text-yellow-400" : "text-zinc-400 hover:text-white"}`;
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-yellow-600 text-lg font-black text-black shadow-[0_0_20px_rgba(234,179,8,0.4)]">V</span>
          <span className="text-[17px] font-black tracking-tight text-white">VANGUARD<span className="text-yellow-400">SHIELD</span></span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <Link href="/" className={link("/")}>Home</Link>
          <Link href="/marketplace" className={link("/marketplace")}>Marketplace</Link>
          <Link href="/marketplace?category=EBOOK" className={link("/marketplace?category=EBOOK")}>Ebooks</Link>
          <Link href="/marketplace?category=COURSE" className={link("/marketplace?category=COURSE")}>Courses</Link>
          <Link href="/marketplace?category=TEMPLATE" className={link("/marketplace?category=TEMPLATE")}>Templates</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          {user ? (<><Link href="/cart" className="relative rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:border-yellow-500/60">Cart {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-yellow-500 text-[11px] font-bold text-black">{cartCount}</span>}</Link><Link href="/dashboard" className="rounded-full bg-yellow-500 px-4 py-2 text-sm font-bold text-black shadow-[0_4px_20px_rgba(234,179,8,0.35)] transition hover:bg-yellow-400">Dashboard</Link></>) : (<><Link href="/login" className="hidden text-sm font-medium text-zinc-300 hover:text-white sm:block">Sign in</Link><Link href="/register" className="rounded-full bg-yellow-500 px-4 py-2 text-sm font-bold text-black shadow-[0_4px_20px_rgba(234,179,8,0.35)] transition hover:bg-yellow-400">Start Selling</Link></>)}
        </div>
      </div>
    </header>
  );
}