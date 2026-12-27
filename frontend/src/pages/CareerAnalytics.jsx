import React, { useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';
import { CheckCircle2, Plus, Trash2, Target } from 'lucide-react';
import { Badge, Card, PageHeader, ScoreRing } from '../components/UI';
import { api } from '../api';

export default function CareerAnalytics({ analytics, onRefresh, onToast }) {
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState(3);

  const stageData = Object.entries(analytics?.pipeline?.stageCounts || {}).map(([stage, count]) => ({
    stage: stage.charAt(0).toUpperCase() + stage.slice(1),
    count,
  }));

  async function addGoal(e) {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    await api.createGoal({ title: goalTitle, targetValue: Number(goalTarget), category: 'Growth' });
    setGoalTitle('');
    await onRefresh();
    onToast('Weekly goal added.');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        code="Module 7 · Career Coach Agent"
        title="Personal Career Growth & Analytics"
        description="Track applications, mock interview performance, skill-gap closure, and overall career readiness."
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-4 bg-[#0f171a] text-white flex items-center gap-4 border-[#1d2e31]">
          <div className="rounded-xl bg-white p-2"><ScoreRing score={analytics?.careerReadiness ?? 0} size={82} stroke={8} /></div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#5eead4]">Career Readiness</div>
            <div className="text-xl font-bold mt-0.5">{analytics?.careerReadiness ?? 0}% · {(analytics?.careerReadiness ?? 0) >= 75 ? 'Interview Ready' : 'Building Momentum'}</div>
            <div className="text-xs text-[#9eb2ac] mt-1">Weighted across Profile & ATS, Interviews, Pipeline & Goals.</div>
          </div>
        </Card>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:col-span-8">
          {(analytics?.pillars || []).filter((p) => p.key !== 'skills').map((p) => (
            <Card key={p.key} className="p-4">
              <div className="text-[11px] font-semibold text-[#5c6a6e]">{p.label}</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#11181a]">{p.score}%</div>
              <div className="mt-2 h-1.5 rounded-full bg-[#e9ece6] overflow-hidden"><div className="h-full bg-[#0f766e]" style={{ width: `${p.score}%` }} /></div>
              <div className="mt-1 text-[10px] text-[#7a868a]">{p.note}</div>
            </Card>
          ))}
          {(() => {
            const goals = analytics?.goals || [];
            const done = goals.filter((g) => g.completed).length;
            const pct = goals.length ? Math.round((done / goals.length) * 100) : 0;
            return (
              <Card className="p-4">
                <div className="text-[11px] font-semibold text-[#5c6a6e]">Weekly Goals</div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#11181a]">{pct}%</div>
                <div className="mt-2 h-1.5 rounded-full bg-[#e9ece6] overflow-hidden"><div className="h-full bg-[#0f766e]" style={{ width: `${pct}%` }} /></div>
                <div className="mt-1 text-[10px] text-[#7a868a]">{done}/{goals.length} completed</div>
              </Card>
            );
          })()}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Mock Interview Score Trend (M5)</h3>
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

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7 space-y-2.5">
          <h3 className="text-sm font-bold">Skill-Gap Closure Roadmap</h3>
          {(analytics?.skills?.roadmap || []).map((item) => (
            <div key={item.skill} className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${item.learned ? 'border-[#b7e0da] bg-[#e6f4f2]/50' : 'border-[#eef0eb] bg-[#fafbf9]'}`}>
              <div>
                <div className="flex items-center gap-2"><strong className="text-xs">{item.skill}</strong><Badge tone={item.learned ? 'teal' : item.priority === 'Critical' ? 'crimson' : 'amber'}>{item.learned ? 'Completed' : item.priority}</Badge></div>
                <div className="text-[11px] text-[#5c6a6e]">{item.resourceHint}</div>
              </div>
              <button onClick={async () => { await api.toggleSkillLearned(item.skill, !item.learned); await onRefresh(); }} className="rounded-lg bg-[#0f766e] px-2.5 py-1 text-[11px] font-semibold text-white">
                {item.learned ? 'Undo' : 'Learned'}
              </button>
            </div>
          ))}
        </Card>

        <Card className="p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold"><Target className="h-4 w-4 text-[#0f766e]" /> Weekly Goals</div>
          <form onSubmit={addGoal} className="flex gap-2">
            <input value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder="Add goal..." className="flex-1 rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs" />
            <input type="number" min={1} value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} className="w-14 rounded-lg border border-[#d4dad0] px-2 py-1.5 text-center font-mono text-xs" />
            <button className="rounded-lg bg-[#0f171a] px-3 text-white"><Plus className="h-4 w-4" /></button>
          </form>
          {(analytics?.goals || []).map((g) => (
            <div key={g.id} className="rounded-lg border border-[#eef0eb] bg-[#fafbf9] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className={g.completed ? 'line-through text-[#0f5f59] font-semibold' : 'font-semibold'}>{g.title}</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px]">{g.currentValue}/{g.targetValue}</span>
                  {!g.completed && <button onClick={async () => { await api.updateGoal(g.id, { currentValue: g.currentValue + 1 }); await onRefresh(); }} className="rounded bg-[#e6f4f2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0f5f59]">+1</button>}
                  {g.completed && <CheckCircle2 className="h-3.5 w-3.5 text-[#0f766e]" />}
                  <button onClick={async () => { await api.deleteGoal(g.id); await onRefresh(); }} className="text-[#8d9a9e] hover:text-[#be123c]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-[#dfe4db] overflow-hidden"><div className="h-full bg-[#0f766e]" style={{ width: `${Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100))}%` }} /></div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
