import React, { useEffect, useState } from 'react';
import { ArrowRight, Bot, Compass, Mic, Send, ShieldAlert, TrendingUp, UserCheck } from 'lucide-react';
import { Badge, Card, ScoreRing } from '../components/UI';
import { api } from '../api';

export default function Dashboard({ user, profile, analytics, logs = [], onNavigate }) {
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    api.getAgents().then((d) => setAgents(d.agents || [])).catch(() => {});
  }, []);

  const modules = [
    { id: 'profile', code: 'M1·M2', title: 'Candidate Profile & Resume Intelligence', icon: UserCheck, metric: `${profile?.atsScore ?? 0}/100`, sub: `${profile?.skills?.length ?? 0} skills extracted`, tone: (profile?.atsScore ?? 0) >= 75 ? 'teal' : 'amber' },
    { id: 'jobs', code: 'M3', title: 'Autonomous Job Discovery', icon: Compass, metric: 'Live', sub: 'Weighted skill & preference matching', tone: 'teal' },
    { id: 'jobs', code: 'M6', title: 'Job Scam Investigation', icon: ShieldAlert, metric: `${analytics?.safety?.highRiskFlagged ?? 0} flagged`, sub: `${analytics?.safety?.investigationsCount ?? 0} forensic reports`, tone: (analytics?.safety?.highRiskFlagged ?? 0) > 0 ? 'crimson' : 'teal' },
    { id: 'applications', code: 'M4', title: 'AI Job Application Assistant', icon: Send, metric: `${analytics?.pipeline?.total ?? 0}`, sub: `${analytics?.pipeline?.stageCounts?.drafted ?? 0} pending approval`, tone: (analytics?.pipeline?.stageCounts?.drafted ?? 0) > 0 ? 'amber' : 'teal' },
    { id: 'interviews', code: 'M5', title: 'AI Mock Interview Academy', icon: Mic, metric: analytics?.interviews?.averageScore ? `${analytics.interviews.averageScore}/100` : '—', sub: `${analytics?.interviews?.totalCompleted ?? 0} completed sessions`, tone: 'teal' },
    { id: 'analytics', code: 'M7', title: 'Personal Career Growth', icon: TrendingUp, metric: `${analytics?.careerReadiness ?? 0}%`, sub: `Response rate ${analytics?.pipeline?.responseRate ?? 0}%`, tone: 'teal' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#1d2e31] bg-[#0f171a] p-6 sm:p-8 text-white">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#0f766e]/30 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#5eead4]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2dd4bf]" />
              Master Orchestrator · 11 Active Agents
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Welcome back, {user?.fullName?.split(' ')[0] || 'Candidate'}.
            </h1>
            <p className="mt-2 text-sm text-[#b2c5bf]">
              OfferShield AI coordinates profile intelligence, safe job discovery, scam forensics, human-approved applications, mock interviews, and career coaching in one workspace.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button onClick={() => onNavigate('jobs')} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#118a80]">
                Discover & Verify Jobs <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => onNavigate('interviews')} className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10">
                Start Mock Interview
              </button>
              <button onClick={() => onNavigate('applications')} className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10">
                Review Pending Approvals
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4 shrink-0">
            <div className="rounded-xl bg-white p-2">
              <ScoreRing score={analytics?.careerReadiness ?? 0} size={84} stroke={8} />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7f948e]">Readiness</div>
              {(analytics?.pillars || []).map((p) => (
                <div key={p.key} className="flex justify-between gap-4">
                  <span className="text-[#c5d5d0]">{p.label}</span>
                  <span className="font-mono font-bold text-white">{p.score}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 7 Modules Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.code}
              onClick={() => onNavigate(m.id)}
              className="group rounded-xl border border-[#e1e5dd] bg-white p-5 text-left transition hover:border-[#0f766e]/50 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f3f5f1] text-[#11181a] group-hover:bg-[#e6f4f2] group-hover:text-[#0f766e]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <Badge tone={m.tone}>{m.metric}</Badge>
              </div>
              <div className="mt-3 font-mono text-[10px] font-semibold text-[#0f766e]">{m.code}</div>
              <h3 className="text-[15px] font-bold text-[#11181a]">{m.title}</h3>
              <p className="mt-1 text-xs text-[#5c6a6e]">{m.sub}</p>
            </button>
          );
        })}
      </div>

      {/* 11-Agent Roster + Live Agent Activity */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <div className="flex items-center gap-2 mb-3.5">
            <Bot className="h-4.5 w-4.5 text-[#0f766e]" />
            <h3 className="text-sm font-bold text-[#11181a]">Multi-Agent Architecture (11 Agents)</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {agents.map((a) => (
              <div key={a.agent} className="rounded-lg border border-[#eef0eb] bg-[#fafbf9] px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#11181a]">{a.agent}</span>
                  <span className="font-mono text-[10px] text-[#0f766e]">Active</span>
                </div>
                <div className="text-[11px] text-[#5c6a6e] mt-0.5">{a.responsibility}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-[#11181a] mb-3">Recent Agent Activity</h3>
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {logs.slice(0, 10).map((l) => (
              <div key={l.id} className="border-b border-[#f0f2ed] pb-2 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="teal">{l.agentName}</Badge>
                  <span className="font-mono text-[10px] text-[#7c8a8e]">{l.module}</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#11181a]">{l.action}</div>
                {l.detail && <div className="text-[11px] text-[#5c6a6e]">{l.detail}</div>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
