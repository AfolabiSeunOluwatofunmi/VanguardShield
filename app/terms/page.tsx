export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-14 space-y-8 text-slate-300 text-sm leading-relaxed">
      <div className="border-b border-white/[0.08] pb-6 space-y-2">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">Legal Compliance</span>
        <h1 className="text-3xl font-extrabold text-white">Terms of Service</h1>
        <p className="text-xs text-slate-500 font-mono">Effective Date: November 14, 2026</p>
      </div>
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <h2 className="text-lg font-bold text-white">1. Creator &amp; Buyer Obligations</h2>
        <p>VanguardShield provides secure digital asset distribution and DRM protection. Creators retain full ownership of intellectual property while granting VanguardShield distribution rights. Creators receive a 90% net revenue share upon successful settlement.</p>
        <h2 className="text-lg font-bold text-white">2. Prohibited Content</h2>
        <p>Uploading illegal, plagiarized, or unauthorized copyrighted material results in immediate account termination and permanent forfeiture of pending balances.</p>
      </div>
    </div>
  );
}