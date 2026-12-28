import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, UserPlus, Search, ChevronDown } from 'lucide-react';
import { api, setToken } from '../api';

const TARGET_ROLES = [
  'Full-Stack Engineer',
  'AI / ML Engineer',
  'AI Engineer',
  'Gen AI Engineer',
  'Agentic AI Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'Data Engineer',
  'DevOps / Platform Engineer',
];

export default function Register({ onSuccess, onGoLogin }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [targetRole, setTargetRole] = useState('Full-Stack Engineer');
  const [roleOpen, setRoleOpen] = useState(false);
  const [roleQuery, setRoleQuery] = useState('');
  const roleRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function handleOutside(e) {
      if (roleRef.current && !roleRef.current.contains(e.target)) setRoleOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.register({ fullName, email, password, phone, location, targetRole, headline: targetRole });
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
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f766e] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#0f766e] font-semibold">Module 1 · AI Candidate Registration</div>
            <h1 className="text-xl font-bold text-[#11181a]">Create Your OfferShield Profile</h1>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-[#f4c0cb] bg-[#fdecef] px-3 py-2 text-xs text-[#a61b39]">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Full Name *</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Priya Sharma" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Email *</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="priya@example.com" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Password *</label>
              <input required minLength={4} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 4 characters" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none" />
            </div>
            <div className="relative" ref={roleRef}>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Primary Target Role</label>
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#7a868a]" />
                <input
                  value={roleOpen ? roleQuery : targetRole}
                  onFocus={() => {
                    setRoleQuery('');
                    setRoleOpen(true);
                  }}
                  onChange={(e) => {
                    setRoleQuery(e.target.value);
                    setTargetRole(e.target.value);
                    setRoleOpen(true);
                  }}
                  placeholder="Search or type target role..."
                  className="w-full rounded-lg border border-[#d4dad0] bg-white pl-8 pr-8 py-2 text-sm text-[#11181a] focus:border-[#0f766e] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setRoleOpen((v) => !v)}
                  className="absolute right-2 p-1 text-[#5c6a6e] hover:text-[#11181a]"
                  aria-label="Toggle roles"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              {roleOpen && (
                <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border border-[#d4dad0] bg-white p-1.5 shadow-lg">
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {TARGET_ROLES.filter((r) => r.toLowerCase().includes(roleQuery.trim().toLowerCase())).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          setTargetRole(role);
                          setRoleOpen(false);
                          setRoleQuery('');
                        }}
                        className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                          targetRole === role ? 'bg-[#e6f4f2] font-semibold text-[#0f5f59]' : 'text-[#2c383b] hover:bg-[#fafbf9]'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                    {roleQuery.trim() && !TARGET_ROLES.some((r) => r.toLowerCase() === roleQuery.trim().toLowerCase()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setTargetRole(roleQuery.trim());
                          setRoleOpen(false);
                          setRoleQuery('');
                        }}
                        className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#0f766e] hover:bg-[#e6f4f2]"
                      >
                        Use "{roleQuery.trim()}"
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Phone (optional)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Location (optional)</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Remote / City" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none" />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" /> {busy ? 'Creating Account...' : 'Register & Launch Profile'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#5c6a6e]">
          Already registered?{' '}
          <button onClick={onGoLogin} className="font-semibold text-[#0f766e] hover:underline">
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
