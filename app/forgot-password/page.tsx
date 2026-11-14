'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devLink, setDevLink] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setDevLink('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || 'Check your email for reset instructions.');
      if (data.devLink) setDevLink(data.devLink);
    } catch (err) {
      setMessage('Network error while requesting password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full glass-panel p-8 rounded-3xl space-y-6">
        <div className="text-center space-y-2">
          <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">Account Recovery</span>
          <h1 className="text-2xl font-extrabold text-white">Reset Your Password</h1>
        </div>

        {message && <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">{message}</div>}

        {devLink && (
          <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs space-y-2">
            <p className="text-cyan-300 font-bold">Dev Reset Link (Simulated Email):</p>
            <a href={devLink} className="text-white underline break-all">{devLink}</a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-mono uppercase text-slate-400">Account Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-[#060911] border border-white/10 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl btn-enterprise-primary text-xs uppercase tracking-wider disabled:opacity-50"
          >
            {loading ? 'Dispatching...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Remembered your password? <Link href="/login" className="text-cyan-400 font-bold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}