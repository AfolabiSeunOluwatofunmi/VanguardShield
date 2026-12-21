import Link from "next/link";
export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#08080F]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-lg font-black text-white">VanguardShield</p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">Premium Marketplace</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">Buy and sell premium digital products in Nigeria. Videos, courses, ebooks and templates, protected for creators.</p>
          <p className="mt-4 text-xs text-zinc-500">Made in Nigeria - Secure payments with Paystack</p>
        </div>
        <div>
          <p className="text-sm font-black text-white">Explore</p>
          <div className="mt-4 grid gap-2 text-sm text-zinc-400">
            <Link href="/marketplace" className="hover:text-amber-300">Marketplace</Link>
            <Link href="/pricing" className="hover:text-amber-300">Pricing</Link>
            <Link href="/dashboard" className="hover:text-amber-300">Creator Dashboard</Link>
            <Link href="/support" className="hover:text-amber-300">Support AI</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-black text-white">Legal</p>
          <div className="mt-4 grid gap-2 text-sm text-zinc-400">
            <Link href="/terms" className="hover:text-amber-300">Terms</Link>
            <Link href="/privacy" className="hover:text-amber-300">Privacy</Link>
            <Link href="/refund" className="hover:text-amber-300">Refund Policy</Link>
            <Link href="/support" className="hover:text-amber-300">Support</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-zinc-600">VanguardShield - Premium Marketplace</div>
    </footer>
  );
}
