import React, { useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  UserCheck,
  Compass,
  Mic,
  TrendingUp,
  LogOut,
  Menu,
  X,
  Cpu,
  FileText,
  Linkedin,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const NAV = [
  { id: 'dashboard', code: 'OS', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', code: 'M1·M2', label: 'Profile', icon: UserCheck },
  { id: 'resume-builder', code: 'RB', label: 'Resume Builder', icon: FileText },
  { id: 'linkedin-analyzer', code: 'LI', label: 'LinkedIn Analyzer', icon: Linkedin },
  { id: 'jobs', code: 'M3·M6', label: 'Jobs & Scam Guard', icon: Compass },
  { id: 'interviews', code: 'M5', label: 'Mock Interviews', icon: Mic },
  { id: 'analytics', code: 'M7', label: 'Career Analytics', icon: TrendingUp },
];

export function Layout({ active, onNavigate, user, readiness = 0, aiStatus, onLogout, children }) {
  const [open, setOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(true);

  const isInterviewActive = active === 'interviews' || active === 'my-interviews';
  const activeLabel =
    active === 'interviews'
      ? 'Start Mock Interview'
      : active === 'my-interviews'
      ? 'My Interviews'
      : NAV.find((n) => n.id === active)?.label;

  const sidebar = (
    <div className="flex h-full flex-col bg-[#0f171a] text-[#d5dfdb]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <button
          onClick={() => { onNavigate('dashboard'); setOpen(false); }}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f766e] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-bold text-white leading-tight">OfferShield AI</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#5eead4]">11-Agent Career OS</div>
          </div>
        </button>
        <button className="lg:hidden text-[#8ea39d]" onClick={() => setOpen(false)}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        <div className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-widest text-[#5e746e]">Workspace</div>
        {NAV.map((item) => {
          if (item.id === 'interviews') {
            return (
              <div key="ai-interview-coach" className="space-y-1">
                <button
                  type="button"
                  onClick={() => setCoachOpen((v) => !v)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-[13px] font-medium transition ${
                    isInterviewActive
                      ? 'bg-[#0f766e]/25 text-white ring-1 ring-[#2dd4bf]/40'
                      : 'text-[#9eb2ac] hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <Mic className={`h-4 w-4 shrink-0 ${isInterviewActive ? 'text-[#2dd4bf]' : 'text-[#6c827c]'}`} />
                  <span className="flex-1 truncate">AI Interview Coach</span>
                  <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${isInterviewActive ? 'bg-[#0f766e] text-white' : 'bg-white/6 text-[#7d938d]'}`}>
                    M5
                  </span>
                  {coachOpen ? <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#7d938d]" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#7d938d]" />}
                </button>
                {coachOpen && (
                  <div className="ml-3 space-y-1 rounded-lg bg-white/[0.03] p-1.5 border border-white/5">
                    <button
                      type="button"
                      onClick={() => { onNavigate('interviews'); setOpen(false); }}
                      className={`flex w-full items-center rounded-md px-3 py-2 text-left text-[12px] font-medium transition ${
                        active === 'interviews'
                          ? 'bg-[#0f766e] text-white font-semibold'
                          : 'text-[#9eb2ac] hover:bg-white/6 hover:text-white'
                      }`}
                    >
                      Start Mock Interview
                    </button>
                    <button
                      type="button"
                      onClick={() => { onNavigate('my-interviews'); setOpen(false); }}
                      className={`flex w-full items-center rounded-md px-3 py-2 text-left text-[12px] font-medium transition ${
                        active === 'my-interviews'
                          ? 'bg-[#0f766e] text-white font-semibold'
                          : 'text-[#9eb2ac] hover:bg-white/6 hover:text-white'
                      }`}
                    >
                      My Interviews
                    </button>
                  </div>
                )}
              </div>
            );
          }

          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { onNavigate(item.id); setOpen(false); }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-[13px] font-medium transition ${
                isActive
                  ? 'bg-[#0f766e]/25 text-white ring-1 ring-[#2dd4bf]/40'
                  : 'text-[#9eb2ac] hover:bg-white/6 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#2dd4bf]' : 'text-[#6c827c]'}`} />
              <span className="flex-1 truncate">{item.label}</span>
              <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${isActive ? 'bg-[#0f766e] text-white' : 'bg-white/6 text-[#7d938d]'}`}>
                {item.code}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-3">
        <button
          onClick={() => { onNavigate('analytics'); setOpen(false); }}
          className="w-full rounded-lg bg-white/5 p-3 text-left hover:bg-white/8 transition"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9eb2ac]">Career Readiness</span>
            <span className="font-mono font-bold text-[#2dd4bf]">{readiness}/100</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#2dd4bf] transition-all duration-500" style={{ width: `${Math.max(4, readiness)}%` }} />
          </div>
        </button>

        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a2a2e] font-mono text-xs font-bold text-[#2dd4bf]">
            {user?.avatarInitials || 'OS'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">{user?.fullName || 'Candidate'}</div>
            <div className="truncate text-[10px] text-[#7f948e]">{user?.email}</div>
          </div>
          <button
            onClick={onLogout}
            title="Sign out"
            className="rounded-lg p-1.5 text-[#7f948e] hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f6f3]">
      <aside className="hidden w-[258px] shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative w-[264px] max-w-[85vw]">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#e1e5dd] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="lg:hidden rounded-lg p-1.5 hover:bg-[#f1f3ee]">
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm font-bold text-[#11181a]">
              OfferShield AI <span className="font-mono text-xs font-medium text-[#0f766e]">/ {activeLabel}</span>
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5dd] bg-[#f8faf7] px-3 py-1 text-[11px] font-medium text-[#2c383b]">
            <Cpu className="h-3.5 w-3.5 text-[#0f766e]" />
            <span>{aiStatus?.label || 'Local Multi-Agent Engine'}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1340px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
