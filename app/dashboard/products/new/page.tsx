'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NewProductPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priceNGN, setPriceNGN] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, category, priceNGN, coverImage, fileUrl }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish asset');

      router.push('/marketplace');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="border-b border-white/[0.08] pb-6">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
          Secure Vault Ingestion
        </span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          Publish Protected Digital Asset
        </h1>
      </div>

      {error && <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="glass-panel p-8 rounded-3xl space-y-6">
        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Product Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Advanced Zero-Trust Architecture Playbook"
            required
            className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Ebooks, Courses, Source Code"
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Price (NGN)</label>
            <input
              type="number"
              value={priceNGN}
              onChange={(e) => setPriceNGN(e.target.value)}
              placeholder="15000"
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail what buyers will learn or receive..."
            rows={4}
            className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Cover Image URL (HTTPS)</label>
          <input
            type="url"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://cdn.vanguardshield.io/covers/asset.jpg"
            className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono text-xs"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Protected Downloadable File URL</label>
          <input
            type="url"
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            placeholder="https://cdn.vanguardshield.io/vault/secure-payload.zip"
            className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 rounded-2xl btn-enterprise-primary text-xs uppercase tracking-wider disabled:opacity-50"
        >
          {loading ? 'Encrypting & Publishing...' : 'Publish Protected Asset'}
        </button>
      </form>
    </div>
  );
}