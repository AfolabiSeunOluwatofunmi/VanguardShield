'use client';

import { useState, useEffect } from 'react';

export default function ProfileSettingsPage() {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/me');
      const data = await res.json();
      if (res.ok && data.user) {
        setName(data.user.name || '');
        setBio(data.user.bio || '');
        setBankName(data.user.bankName || '');
        setAccountNumber(data.user.accountNumber || '');
        setAccountName(data.user.accountName || '');
      }
    } catch (err) {
      console.error('Failed to load profile');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, bio, bankName, accountNumber, accountName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');

      setSuccess('Profile and banking details updated successfully.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="border-b border-white/[0.08] pb-6">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">Account Management</span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">Profile &amp; Payout Settings</h1>
      </div>

      {error && <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>}
      {success && <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{success}</div>}

      <form onSubmit={handleSave} className="glass-panel p-8 rounded-3xl space-y-6">
        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Creator Bio / Tagline</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            placeholder="Tell buyers about your expertise..."
            className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="border-t border-white/[0.08] pt-6 space-y-4">
          <h3 className="text-lg font-bold text-white">Payout Banking Information (Paystack Settlement)</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g., Guaranty Trust Bank"
                className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Account Number</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="0123456789"
                className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">Account Holder Name</label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="Afolabi Seun Oluwatofunmi"
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 rounded-2xl btn-enterprise-primary text-xs uppercase tracking-wider disabled:opacity-50"
        >
          {loading ? 'Saving Changes...' : 'Save Profile Settings'}
        </button>
      </form>
    </div>
  );
}