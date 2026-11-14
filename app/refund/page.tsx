export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-14 space-y-8 text-slate-300 text-sm leading-relaxed">
      <div className="border-b border-white/[0.08] pb-6 space-y-2">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">Legal Compliance</span>
        <h1 className="text-3xl font-extrabold text-white">Refund Policy</h1>
        <p className="text-xs text-slate-500 font-mono">Effective Date: November 14, 2026</p>
      </div>
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <h2 className="text-lg font-bold text-white">24-Hour Digital Asset Guarantee</h2>
        <p>Due to the instant downloadable nature of digital intellectual property, refunds are granted within 24 hours of purchase strictly if the downloadable file is missing or corrupted.</p>
      </div>
    </div>
  );
}