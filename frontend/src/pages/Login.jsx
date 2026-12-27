import React, { useState } from 'react';
import { ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { api, setToken } from '../api';

export default function Login({ onSuccess, onGoRegister }) {
  const [email, setEmail] = useState('alex@offershield.ai');
  const [password, setPassword] = useState('demo1234');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.login({ email, password });
      setToken(res.token);
      onSuccess(res.user, res.profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0f171a] flex items-center justify-center p-4">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl lg:grid-cols-2">
        {/* Left brand panel */}
        <div className="bg-gradient-to-br from-[#0f171a] via-[#132528] to-[#0f514b] p-8 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f766e]">
                <ShieldCheck className="h-5.5 w-5.5" />
              </div>
              <div>
                <div className="font-display text-base font-bold">OfferShield AI</div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#5eead4]">Career Intelligence & Job Security</div>
              </div>
            </div>
            <h1 className="text-2xl font-bold leading-tight">
              Your career, protected by 11 specialized AI agents.
            </h1>
            <p className="mt-3 text-sm text-[#b4c8c2] leading-relaxed">
              From resume intelligence and match-ranked discovery to human-approved applications, mock interviews, and real-time scam forensics.
            </p>
          </div>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-[#cde0da]">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#5eead4] mb-1">
              <Sparkles className="h-3 w-3" /> Demo Candidate Ready
            </div>
            Email: <strong className="text-white">alex@offershield.ai</strong> · Password: <strong className="text-white">demo1234</strong>
          </div>
        </div>

        {/* Right form */}
        <div className="p-8 flex flex-col justify-center">
          <h2 className="text-xl font-bold text-[#11181a]">Sign in to OfferShield AI</h2>
          <p className="mt-1 text-xs text-[#5c6a6e]">Access your personalized multi-agent career workspace.</p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#f4c0cb] bg-[#fdecef] px-3 py-2 text-xs text-[#a61b39]">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
            >
              {busy ? 'Signing in...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#5c6a6e]">
            New candidate?{' '}
            <button onClick={onGoRegister} className="font-semibold text-[#0f766e] hover:underline">
              Create your account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
