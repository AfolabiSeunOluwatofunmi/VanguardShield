"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, ChevronDown } from "lucide-react";
import NotificationsBell from "./NotificationsBell";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/pricing", label: "Pricing" },
  { href: "/support", label: "Support AI" },
  { href: "/cart", label: "Cart" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => { fetch("/api/me").then(r => r.json()).then(d => setUser(d.user)).catch(() => {}); }, [pathname]);
  useEffect(() => { setMobileOpen(false); setShowMenu(false); }, [pathname]);
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }).catch(() => {}); setUser(null); router.push("/login"); router.refresh(); };
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname?.startsWith(href);
  const linkClass = (href: string) => isActive(href) ? "rounded-full bg-amber-400/15 px-3 py-2 font-bold text-amber-300" : "rounded-full px-3 py-2 text-zinc-300 hover:bg-white/5 hover:text-white";

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0B12]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 text-lg font-black text-black">V</span>
          <span className="leading-none">
            <span className="block text-[17px] font-black text-white">VanguardShield</span>
            <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">Premium Marketplace</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 text-[13px] font-semibold lg:flex">
          {LINKS.map(l => <Link key={l.href} href={l.href} className={linkClass(l.href)}>{l.label}</Link>)}
        </nav>

        <div className="flex items-center gap-2">
          <NotificationsBell />
          {user ? (
            <div className="relative hidden sm:block">
              <button onClick={() => setShowMenu(!showMenu)} className="flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-black text-black">
                Hi, {user.name?.split(" ")[0] || "User"} <ChevronDown size={14} />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#12121C] shadow-2xl">
                  <div className="border-b border-white/10 px-4 py-3">
                    <p className="text-sm font-black text-white">{user.name}</p>
                    <p className="truncate text-xs text-zinc-400">{user.email}</p>
                    <p className="mt-1 inline-block rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-black text-amber-300">{user.plan || "FREE"} PLAN</p>
                  </div>
                  <Link href="/dashboard" className="block px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">My Dashboard</Link>
                  <Link href="/orders" className="block px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">My Orders</Link>
                  <Link href="/pricing" className="block px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">Upgrade Plan</Link>
                  <button onClick={logout} className="block w-full px-4 py-3 text-left text-sm font-black text-red-400 hover:bg-red-400/10">Logout</button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/5">Login</Link>
              <Link href="/register" className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-black text-black">Sign Up Free</Link>
            </div>
          )}
          <button onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white lg:hidden">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-white/10 px-4 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
            {LINKS.map(l => <Link key={l.href} href={l.href} className={isActive(l.href) ? "rounded-2xl bg-amber-400/15 px-4 py-3 font-bold text-amber-300" : "rounded-2xl bg-white/5 px-4 py-3 text-zinc-200"}>{l.label}</Link>)}
          </div>
          {user ? (
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
              <span className="text-sm font-bold text-white">{user.name} <span className="text-amber-300">({user.plan || "FREE"})</span></span>
              <button onClick={logout} className="rounded-full bg-red-500/15 px-4 py-2 text-sm font-bold text-red-300">Logout</button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/login" className="rounded-2xl border border-white/15 px-4 py-3 text-center text-sm font-bold text-white">Login</Link>
              <Link href="/register" className="rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-center text-sm font-black text-black">Sign Up Free</Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
