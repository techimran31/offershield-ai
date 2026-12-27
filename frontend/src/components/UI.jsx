import React from 'react';
import { X } from 'lucide-react';

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-xl border border-[#e1e5dd] bg-white shadow-[0_1px_2px_rgba(15,23,24,0.03)] ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'neutral', className = '' }) {
  const map = {
    neutral: 'bg-[#f1f3ee] text-[#3d4a4e] border-[#dde2d9]',
    teal: 'bg-[#e6f4f2] text-[#0f5f59] border-[#b7e0da]',
    amber: 'bg-[#fef3e2] text-[#9a4d09] border-[#f4d7a4]',
    crimson: 'bg-[#fdecef] text-[#a61b39] border-[#f4c0cb]',
    blue: 'bg-[#edf3fe] text-[#1d4ed8] border-[#c7dafc]',
    dark: 'bg-[#0f171a] text-white border-[#0f171a]',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${map[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function ScoreRing({ score = 0, size = 76, stroke = 7, label, mode = 'score' }) {
  const val = Math.max(0, Math.min(100, Math.round(score)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (val / 100) * c;
  const color =
    mode === 'risk'
      ? val >= 70 ? '#be123c' : val >= 45 ? '#dc2626' : val >= 20 ? '#d97706' : '#0f766e'
      : val >= 75 ? '#0f766e' : val >= 50 ? '#d97706' : '#be123c';

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e9ece6" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono text-base font-bold tabular-nums text-[#11181a]">
          {val}
        </div>
      </div>
      {label && <span className="text-[11px] font-medium text-[#5c6a6e]">{label}</span>}
    </div>
  );
}

export function PageHeader({ code, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {code && (
          <div className="mb-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0f766e]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" />
            {code}
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-[#11181a]">{title}</h1>
        <p className="mt-1 text-sm text-[#5c6a6e]">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#e1e5dd] bg-white shadow-2xl">
        <div className="sticky top-0 flex items-start justify-between border-b border-[#e1e5dd] bg-white px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-[#11181a]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#5c6a6e]">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#5c6a6e] hover:bg-[#f1f3ee]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function formatSalary(lo, hi) {
  if (!lo && !hi) return 'Compensation unlisted';
  if (lo && hi) return `$${Math.round(lo / 1000)}k – $${Math.round(hi / 1000)}k`;
  return `$${Math.round((lo || hi) / 1000)}k+`;
}

export function scamBadge(status, score) {
  if (status === 'critical') return { tone: 'crimson', label: `Critical Risk (${score ?? '?'})` };
  if (status === 'high_risk') return { tone: 'crimson', label: `High Risk (${score ?? '?'})` };
  if (status === 'moderate') return { tone: 'amber', label: `Moderate Risk (${score ?? '?'})` };
  if (status === 'safe') return { tone: 'teal', label: `Verified Safe (${score ?? 0})` };
  return { tone: 'neutral', label: 'Unchecked' };
}
