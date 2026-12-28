import React from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Compass,
  ScanSearch,
  Mic,
  Rocket,
} from 'lucide-react';
import { Footer } from '../components/Footer';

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

export default function Welcome({ onSignIn }) {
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
          {/* Editorial-Security Hero */}
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#dce2d8] bg-white px-3 py-1 shadow-xs">
              <span className="h-1.5 w-1.5 shrink-0 rounded-xs bg-[#0f766e]" />
              <span className="font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-[#2c383b] whitespace-nowrap">
                Career Intelligence · Job Security
              </span>
            </div>

            <h1 className="mt-4 font-display text-[28px] font-bold tracking-tight text-[#11181a] leading-[1.14] sm:text-4xl lg:text-[44px]">
              Welcome to{' '}
              <span className="whitespace-nowrap">OfferShield AI</span>
              <span className="mt-1 block text-[#0f766e]">
                Your Career, Protected.
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#5c6a6e] sm:text-base">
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
                <Rocket className="h-4 w-4" />
                Grow Your Career
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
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
      <Footer />
    </div>
  );
}
