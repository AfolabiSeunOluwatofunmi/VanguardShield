'use client';

import { useState } from 'react';

export default function PayoutsDashboardPage() {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/payouts/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payout request failed');

      setSuccess(data.message);
      setAmount('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <div className="border-b border-white/[0.08] pb-6">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
          Financial Settlements
        </span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          Creator Payout Center
        </h1>
      </div>

      {error && <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
      {success && <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{success}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-8 rounded-3xl space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Available Balance</p>
          <p className="text-4xl font-black text-white font-mono">NGN 142,500</p>
          <p className="text-xs text-slate-500">Minimum withdrawal limit: NGN 10,000</p>
        </div>

        <div className="glass-panel p-8 rounded-3xl space-y-4">
          <h2 className="text-lg font-bold text-white">Request Bank Payout</h2>
          <form onSubmit={handleRequestPayout} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1">Amount (NGN)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="10000"
                required
                className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl btn-enterprise-primary text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {loading ? 'Submitting Request...' : 'Request Payout via Paystack'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}