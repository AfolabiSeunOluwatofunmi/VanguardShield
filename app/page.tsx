import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel text-xs font-mono text-cyan-300 border border-cyan-500/30">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              ZERO-TRUST CONTENT PROTECTION ENGINE v2.0
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
              Sell Your Knowledge.{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                Keep 90% &amp; Stop Piracy.
              </span>
            </h1>

            <p className="text-lg text-slate-300 max-w-2xl leading-relaxed">
              The enterprise digital marketplace engineered for creators, educators, and software publishers. Stream encrypted HLS video, watermarked PDFs, and licensed assets with hardware-bound session tracking.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
              <Link
                href="/dashboard/products/new"
                className="px-8 py-4 rounded-2xl btn-enterprise-primary text-sm uppercase tracking-wider text-center"
              >
                Launch Protected Product →
              </Link>
              <Link
                href="/marketplace"
                className="px-8 py-4 rounded-2xl btn-enterprise-cyan text-sm uppercase tracking-wider text-center"
              >
                Browse Marketplace
              </Link>
            </div>

            {/* Enterprise Trust Metrics */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/[0.08]">
              <div>
                <p className="text-2xl sm:text-3xl font-black text-white font-mono">90%</p>
                <p className="text-xs text-slate-400 mt-1">Creator Payout Share</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-cyan-400 font-mono">AES-128</p>
                <p className="text-xs text-slate-400 mt-1">Chunked HLS Encryption</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">&lt; 1.8s</p>
                <p className="text-xs text-slate-400 mt-1">Global Edge Delivery</p>
              </div>
            </div>
          </div>

          {/* Right Column: Live Cryptographic Security HUD Preview */}
          <div className="lg:col-span-5">
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-cyan-500/20 relative">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">VAULT_TELEMETRY // LIVE</span>
              </div>

              <div className="py-6 space-y-4 font-mono text-xs">
                <div className="p-4 rounded-2xl bg-[#060911]/90 border border-white/[0.06] space-y-2">
                  <div className="flex justify-between text-slate-400">
                    <span>ASSET_STREAM:</span>
                    <span className="text-cyan-400">HLS_ENCRYPTED_M3U8</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>WATERMARK_OVERLAY:</span>
                    <span className="text-emerald-400">KINETIC_ACTIVE</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>DEVICE_LOCK:</span>
                    <span className="text-amber-400">MAX 2 HARDWARE IDs</span>
                  </div>
                </div>

                {/* Simulated Kinetic Watermark Badge */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-blue-600/10 border border-cyan-500/30 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-cyan-300 font-bold">FORENSIC TRACE ID</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">buyer@enterprise.io • IP: 104.28.14.92</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    VERIFIED
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
                <span>Instant Paystack &amp; Global Settlement</span>
                <span className="text-amber-400 font-bold">0% Piracy Leakage</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Security Pillars Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.08]">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
            Defense-In-Depth Architecture
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Built for High-Value Digital Intellectual Property
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel glass-panel-hover p-8 rounded-3xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-mono font-bold text-lg">
              01
            </div>
            <h3 className="text-xl font-bold text-white">Dynamic Kinetic Watermarking</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every viewer session overlays floating cryptographic identity markers (email, IP, transaction hash) that deter screen capture and trace leaks instantly.
            </p>
          </div>

          <div className="glass-panel glass-panel-hover p-8 rounded-3xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-lg">
              02
            </div>
            <h3 className="text-xl font-bold text-white">Built-In Creator Ad Network</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Promote your digital courses and assets directly at the top of the marketplace with real-time impression, click, and conversion telemetry.
            </p>
          </div>

          <div className="glass-panel glass-panel-hover p-8 rounded-3xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono font-bold text-lg">
              03
            </div>
            <h3 className="text-xl font-bold text-white">Automated Paystack Settlement</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Frictionless checkout supporting Cards, Bank Transfers, and USSD with cryptographic webhook verification and instant buyer file unlocking.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}