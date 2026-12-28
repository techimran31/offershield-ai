import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api, setToken } from '../api';
import logo from '../assets/offershield-logo.jpg';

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
        <div className="bg-gradient-to-br from-[#0f171a] via-[#132528] to-[#0f514b] p-8 text-white flex flex-col justify-center">
          <div>
            <div className="inline-flex items-center rounded-xl bg-white px-3.5 py-2 shadow-xs mb-8">
              <img
                src={logo}
                alt="OfferShield AI"
                className="h-8 w-auto object-contain"
              />
            </div>
            <h1 className="text-2xl font-bold leading-tight">
              Build Your Dream Career with{' '}
              <span className="text-[#2dd4bf]">AI-Powered</span> Protection.
            </h1>
            <p className="mt-3 text-sm text-[#b4c8c2] leading-relaxed">
              Smarter guidance for job seekers — from resume optimization to
              interview preparation and real-time scam protection.
            </p>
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
