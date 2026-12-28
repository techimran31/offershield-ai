import React from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Compass,
  ScanSearch,
  Mic,
  Lock,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

const AGENT_ROWS = [
  { code: 'M1·M2', name: 'Resume & Profile Intelligence', state: 'Parsed' },
  { code: 'M3', name: 'Match-Ranked Job Discovery', state: 'Calibrated' },
  { code: 'M4', name: 'Human-Approved Applications', state: 'Gated' },
  { code: 'M5', name: 'AI Mock Interview Coach', state: 'Ready' },
  { code: 'M6', name: 'Real-Time Scam Forensics', state: 'Verified' },
  { code: 'M7', name: 'Career Readiness Analytics', state: 'Live' },
];

const HIGHLIGHTS = [
  {
    code: '01 · DISCOVERY',
    title: 'Smart Job Matching',
    description:
      'Match-ranked opportunities calibrated to your parsed resume, core skills, and target compensation.',
    meta: 'Resume-calibrated scoring',
    icon: Compass,
  },
  {
    code: '02 · FORENSICS',
    title: 'Scam Guard Forensics',
    description:
      'Real-time listing and offer verification that flags ghost roles, domain spoofing, and phishing traps.',
    meta: 'Domain & offer verification',
    icon: ScanSearch,
  },
  {
    code: '03 · COACHING',
    title: 'AI Mock Interviews',
    description:
      'Role-specific voice and text practice sessions with structured rubrics and readiness scoring.',
    meta: 'Voice + rubric feedback',
    icon: Mic,
  },
];

export default function Welcome({ onSignIn, onRegister }) {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#f4f6f3] text-[#11181a] overflow-x-hidden">
      {/* Subtle architectural hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(220,226,216,0.45)_1px,transparent_1px),linear-gradient(to_bottom,rgba(220,226,216,0.45)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_20%,#000_40%,transparent_100%)]"
      />

      {/* Header */}
      <header className="relative z-10 border-b border-[#dce2d8] bg-[#f4f6f3]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0f766e] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-[#11181a] leading-tight">
                OfferShield AI
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#0f766e]">
                11-Agent Career OS
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#0f171a] bg-[#0f171a] px-4 text-xs font-semibold text-white transition hover:bg-[#1a282d] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f6f3]"
          >
            Sign In
            <ArrowRight className="h-3.5 w-3.5 text-[#2dd4bf]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col justify-center">
        <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-9">
          {/* Asymmetric Editorial-Security Hero */}
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: Editorial Welcome Copy & CTAs */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-md border border-[#dce2d8] bg-white px-3 py-1 shadow-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-xs bg-[#0f766e]" />
                <span className="font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-[#2c383b] whitespace-nowrap">
                  Career Intelligence · Job Security
                </span>
              </div>

              <h1 className="mt-4 font-display text-[28px] font-bold tracking-tight text-[#11181a] leading-[1.14] sm:text-4xl lg:text-[42px]">
                Welcome to{' '}
                <span className="whitespace-nowrap">OfferShield AI</span>
                <span className="mt-1 block text-[#0f766e]">
                  Your Career, Protected.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#5c6a6e] sm:text-base">
                A coordinated 11-agent workspace built for job seekers: from
                resume intelligence and match-ranked job discovery to
                human-approved applications, mock interviews, and real-time scam
                forensics.
              </p>

              <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-3.5">
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-transparent bg-[#0f766e] px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d625b] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f6f3]"
                >
                  Sign In to Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onRegister}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#dce2d8] bg-white px-6 text-sm font-semibold text-[#11181a] transition hover:border-[#b9c4b4] hover:bg-[#fafbf9] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f6f3]"
                >
                  Create an Account
                </button>
              </div>
            </div>

            {/* Right: Obsidian 11-Agent Security Dossier */}
            <aside
              aria-label="OfferShield 11-Agent Architecture Overview"
              className="lg:col-span-5 rounded-2xl border border-[#1f3235] bg-[#0f171a] p-5 text-white shadow-lg"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-[#2dd4bf]" />
                  <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-[#5eead4]">
                    Agent Architecture Brief
                  </span>
                </div>
                <span className="rounded-md border border-[#2dd4bf]/30 bg-[#0f766e]/25 px-2 py-0.5 font-mono text-[10px] font-medium text-[#5eead4]">
                  11 AGENTS
                </span>
              </div>

              <ul className="mt-3 divide-y divide-white/8">
                {AGENT_ROWS.map((row) => (
                  <li
                    key={row.code}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-11 shrink-0 font-mono text-[10px] font-medium text-[#7fb5ab]">
                        {row.code}
                      </span>
                      <span className="truncate text-[#e3ece9] font-medium">
                        {row.name}
                      </span>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#5eead4]">
                      <CheckCircle2 className="h-3 w-3 text-[#2dd4bf]" />
                      {row.state}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] text-[#9eb2ac]">
                <span>Human-in-the-loop approval</span>
                <span className="text-[#5eead4]">Local-first</span>
              </div>
            </aside>
          </div>

          {/* 3-Card Feature Highlight Row */}
          <div className="mt-8 lg:mt-9 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.code}
                  className="flex flex-col justify-between rounded-2xl border border-[#dce2d8] bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#dce2d8] bg-[#f4f6f3] text-[#0f766e]">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-[#5c6a6e]">
                        {item.code}
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-lg font-bold text-[#11181a] leading-snug">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5c6a6e]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-[#eef1ec] pt-3 font-mono text-[11px] text-[#0f766e]">
                    {item.meta}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-[#dce2d8] bg-white/80">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0f171a] text-[#2dd4bf]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-display text-xs font-bold text-[#11181a]">
                OfferShield AI
              </span>
              <span className="text-[#dce2d8]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#5c6a6e]">
                Autonomous Career Intelligence &amp; Job Security
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5c6a6e]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#0f766e]">
              <Lock className="h-3 w-3 shrink-0" />
              Local-First 11-Agent Architecture
            </span>
            <span className="hidden lg:inline text-[#dce2d8]" aria-hidden="true">
              |
            </span>
            <span>&copy; 2026 OfferShield AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
