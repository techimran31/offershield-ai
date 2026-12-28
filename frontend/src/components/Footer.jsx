import React from 'react';
import { ShieldCheck, Rocket } from 'lucide-react';

export function Footer({ maxWidthClass = 'max-w-6xl' }) {
  return (
    <footer className="relative z-10 mt-auto border-t border-[#dce2d8] bg-white/80">
      <div
        className={`mx-auto flex ${maxWidthClass} flex-col items-start justify-between gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:px-8`}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0f171a] text-[#2dd4bf]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-xs font-bold text-[#11181a]">
              OfferShield AI
            </span>
            <span className="hidden sm:inline text-[#dce2d8]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-[#5c6a6e]">
              Autonomous Career Intelligence &amp; Job Security
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5c6a6e]">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#0f766e]">
            <Rocket className="h-3.5 w-3.5 shrink-0" />
            Build Your Dream Career with AI-Powered Protection
          </span>
          <span className="hidden lg:inline text-[#dce2d8]" aria-hidden="true">
            |
          </span>
          <span>&copy; 2026 OfferShield AI</span>
        </div>
      </div>
    </footer>
  );
}
