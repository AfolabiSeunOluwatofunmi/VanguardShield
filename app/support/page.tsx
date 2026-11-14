export default function SupportPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-14 space-y-8">
      <div className="border-b border-white/[0.08] pb-6 text-center space-y-2">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
          24/7 Enterprise Assistance
        </span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          VanguardShield Support Center
        </h1>
        <p className="text-sm text-slate-400">
          Instant answers regarding DRM licensing, Paystack settlements, and creator payouts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-8 rounded-3xl space-y-3">
          <h3 className="text-lg font-bold text-white">How do I access my purchased file?</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Immediately following a successful Paystack transaction, you are redirected to a verified receipt page with an instant secure download token. You can also revisit your downloads anytime under <span className="text-cyan-400">My Purchases</span>.
          </p>
        </div>

        <div className="glass-panel p-8 rounded-3xl space-y-3">
          <h3 className="text-lg font-bold text-white">When are creator payouts settled?</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Creator balances are automatically credited upon successful order verification. You retain 90% of gross revenue, and payouts to Nigerian bank accounts process within 2 to 5 business days.
          </p>
        </div>
      </div>
    </div>
  );
}