'use client';

import { useState, useEffect } from 'react';

interface Product {
  id: string;
  title: string;
  priceNGN: number;
}

interface Ad {
  id: string;
  title: string;
  budgetNGN: number;
  durationDays: number;
  status: string;
  impressions: number;
  clicks: number;
  product: Product;
}

export default function AdsDashboardPage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [productId, setProductId] = useState('');
  const [title, setTitle] = useState('');
  const [budgetNGN, setBudgetNGN] = useState('');
  const [durationDays, setDurationDays] = useState('7');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const adsRes = await fetch('/api/ads');
      const adsData = await adsRes.json();
      if (adsRes.ok) setAds(adsData.ads || []);

      const prodRes = await fetch('/api/products');
      const prodData = await prodRes.json();
      if (prodRes.ok) setProducts(prodData.products || []);
    } catch (err) {
      setError('Failed to synchronize advertising telemetry.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, title, budgetNGN, durationDays }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to deploy campaign');

      setSuccess('Ad campaign successfully deployed to network edge.');
      setTitle('');
      setBudgetNGN('');
      setProductId('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Aggregate metrics
  const totalImpressions = ads.reduce((acc, ad) => acc + ad.impressions, 0);
  const totalClicks = ads.reduce((acc, ad) => acc + ad.clicks, 0);
  const totalSpend = ads.reduce((acc, ad) => acc + ad.budgetNGN, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
            Network Promotion Engine
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
            Creator Ads Dashboard
          </h1>
        </div>
        <div className="px-4 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs font-mono text-cyan-300">
          PRO PLAN ACTIVE // AD NETWORK UNLOCKED
        </div>
      </div>

      {error && <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
      {success && <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{success}</div>}

      {/* Analytics Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-3xl space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Total Impressions</p>
          <p className="text-3xl font-black text-white font-mono">{totalImpressions.toLocaleString()}</p>
        </div>
        <div className="glass-panel p-6 rounded-3xl space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Network Clicks</p>
          <p className="text-3xl font-black text-cyan-400 font-mono">{totalClicks.toLocaleString()}</p>
        </div>
        <div className="glass-panel p-6 rounded-3xl space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">Total Ad Spend</p>
          <p className="text-3xl font-black text-amber-400 font-mono">NGN {totalSpend.toLocaleString()}</p>
        </div>
      </div>

      {/* Campaign Deployment Form */}
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <h2 className="text-xl font-bold text-white">Deploy New Ad Campaign</h2>
        <form onSubmit={handleCreateAd} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Campaign Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Global Security Masterclass Promo"
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Select Digital Product</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="" className="bg-[#060911]">-- Choose Product --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#060911]">
                  {p.title} (NGN {p.priceNGN})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Budget (NGN)</label>
            <input
              type="number"
              value={budgetNGN}
              onChange={(e) => setBudgetNGN(e.target.value)}
              placeholder="10000"
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Duration (Days)</label>
            <input
              type="number"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono"
            />
          </div>

          <div className="md:col-span-2 pt-2">
            <button
              type="submit"
              className="w-full py-4 rounded-2xl btn-enterprise-primary text-xs uppercase tracking-wider"
            >
              Authorize &amp; Launch Campaign
            </button>
          </div>
        </form>
      </div>

      {/* Campaigns Table */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className="px-6 py-5 border-b border-white/[0.08]">
          <h2 className="text-lg font-bold text-white">Active &amp; Historical Campaigns</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-slate-400 font-mono text-sm">Querying active campaigns...</div>
        ) : ads.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">No ad campaigns found. Deploy your first campaign above.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-slate-400 font-mono text-xs uppercase tracking-wider bg-white/[0.02]">
                  <th className="py-4 px-6">Campaign</th>
                  <th className="py-4 px-6">Product</th>
                  <th className="py-4 px-6">Budget</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Impressions</th>
                  <th className="py-4 px-6">Clicks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] font-mono text-xs">
                {ads.map((ad) => (
                  <tr key={ad.id} className="hover:bg-white/[0.02] transition">
                    <td className="py-4 px-6 font-sans font-bold text-white">{ad.title}</td>
                    <td className="py-4 px-6 text-slate-300">{ad.product?.title || 'N/A'}</td>
                    <td className="py-4 px-6 text-amber-400">NGN {ad.budgetNGN.toLocaleString()}</td>
                    <td className="py-4 px-6">
                      <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px]">
                        {ad.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-300">{ad.impressions}</td>
                    <td className="py-4 px-6 text-cyan-400">{ad.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}