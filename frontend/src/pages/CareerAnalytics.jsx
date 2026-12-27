import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';
import { Card, PageHeader, ScoreRing } from '../components/UI';

export default function CareerAnalytics({ analytics }) {
  const stageData = Object.entries(analytics?.pipeline?.stageCounts || {}).map(([stage, count]) => ({
    stage: stage.charAt(0).toUpperCase() + stage.slice(1),
    count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        code="Module 7 · Career Coach Agent"
        title="Personal Career Growth & Analytics"
        description="Track applications, mock interview performance, and overall career readiness."
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-4 bg-[#0f171a] text-white flex items-center gap-4 border-[#1d2e31]">
          <div className="rounded-xl bg-white p-2"><ScoreRing score={analytics?.careerReadiness ?? 0} size={82} stroke={8} /></div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#5eead4]">Career Readiness</div>
            <div className="text-xl font-bold mt-0.5">{analytics?.careerReadiness ?? 0}% · {(analytics?.careerReadiness ?? 0) >= 75 ? 'Interview Ready' : 'Building Momentum'}</div>
            <div className="text-xs text-[#9eb2ac] mt-1">Weighted across Profile & ATS, Interviews & Pipeline.</div>
          </div>
        </Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:col-span-8">
          {(analytics?.pillars || []).filter((p) => p.key !== 'skills').map((p) => (
            <Card key={p.key} className="p-4">
              <div className="text-[11px] font-semibold text-[#5c6a6e]">{p.label}</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#11181a]">{p.score}%</div>
              <div className="mt-2 h-1.5 rounded-full bg-[#e9ece6] overflow-hidden"><div className="h-full bg-[#0f766e]" style={{ width: `${p.score}%` }} /></div>
              <div className="mt-1 text-[10px] text-[#7a868a]">{p.note}</div>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Mock Interview performance graph</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.interviews?.trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0eb" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="score" stroke="#0f766e" strokeWidth={2.5} fill="#0f766e" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Application Pipeline Funnel (M4)</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0eb" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f171a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
