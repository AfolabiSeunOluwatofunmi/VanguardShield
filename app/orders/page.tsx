import Link from 'next/link';

export default function BuyerOrdersPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="border-b border-white/[0.08] pb-6">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
          Customer Portal
        </span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          My Purchases &amp; Secured Downloads
        </h1>
      </div>

      <div className="glass-panel p-8 rounded-3xl text-center space-y-4">
        <div className="w-16 h-16 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl flex items-center justify-center text-cyan-400 text-2xl mx-auto font-mono">
          🛡️
        </div>
        <h2 className="text-xl font-bold text-white">Your Encrypted Vault is Ready</h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          All products purchased through verified Paystack transactions appear here with secure download links and kinetic watermarking.
        </p>
        <div className="pt-2">
          <Link href="/marketplace" className="inline-block px-6 py-3 rounded-xl btn-enterprise-primary text-xs uppercase tracking-wider">
            Explore Marketplace Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}