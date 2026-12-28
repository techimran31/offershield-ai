import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Badge, Card, PageHeader, ScoreRing } from '../components/UI';
import { api } from '../api';
import Applications from './Applications';

export default function Jobs({
  searchedJobs = [],
  onSearchedJobs,
  pendingJobId,
  onClearPending,
  onRefresh,
  onToast,
}) {
  const [mode, setMode] = useState('discover'); // 'discover' (M3 + M4) | 'scam' (M6)

  // Module 6 Scam Guard state
  const [reports, setReports] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [scanForm, setScanForm] = useState({
    jobId: null,
    companyName: '',
    jobTitle: '',
    jobUrl: '',
    companyUrl: '',
    recruiterEmail: '',
    offeredSalary: '',
    jobDescription: '',
    recruiterMessage: '',
  });
  const [busy, setBusy] = useState(false);

  async function loadReports(selectId) {
    try {
      const res = await api.getScamReports();
      setReports(res.reports || []);
      if (selectId) setActiveReport((res.reports || []).find((r) => r.id === selectId) || res.reports?.[0] || null);
      else if (!activeReport && res.reports?.[0]) setActiveReport(res.reports[0]);
    } catch (e) {
      onToast(e.message, 'err');
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  function openScamCheck(job) {
    setScanForm({
      jobId: job.id,
      companyName: job.company || '',
      jobTitle: job.title || '',
      jobUrl: job.url || '',
      companyUrl: job.companyDomain || job.url || '',
      recruiterEmail: job.recruiterEmail || '',
      offeredSalary: job.salaryMin ? `$${job.salaryMin.toLocaleString()} - $${job.salaryMax.toLocaleString()}` : '',
      jobDescription: job.description || '',
      recruiterMessage: '',
    });
    setMode('scam');
    onToast(`Loaded "${job.title}" into Verification Agent.`);
  }

  async function handleScan(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.verifyScam(scanForm);
      await loadReports(res.report.id);
      await onRefresh();
      onToast(`Verification Agent scored risk: ${res.report.riskScore}/100 (${res.report.verdict}).`);
    } catch (err) {
      onToast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        code="Modules 3, 4 & 6 · Job Discovery, Applications & Verification"
        title="Jobs & Scam Investigation"
        description="Search jobs, prepare tailored applications with human approval, and run forensic legitimacy verification before applying."
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => setMode('discover')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${mode === 'discover' ? 'bg-[#0f171a] text-white' : 'bg-white border border-[#d4dad0] text-[#2c383b]'}`}
            >
              M3 · Job Discovery
            </button>
            <button
              onClick={() => setMode('scam')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 ${mode === 'scam' ? 'bg-[#be123c] text-white' : 'bg-white border border-[#d4dad0] text-[#2c383b]'}`}
            >
              <ShieldAlert className="h-3.5 w-3.5" /> M6 · Scam Investigation
            </button>
          </div>
        }
      />

      {mode === 'discover' ? (
        <Applications
          embedded
          searchedJobs={searchedJobs}
          onSearchedJobs={onSearchedJobs}
          pendingJobId={pendingJobId}
          onClearPending={onClearPending}
          onVerifyJob={openScamCheck}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#11181a]">Verification Agent Scanner</h3>
              <button
                type="button"
                onClick={() => setScanForm({
                  jobId: null,
                  companyName: 'Vertex Global Careers',
                  jobTitle: 'Remote AI Assistant',
                  jobUrl: 'http://vertex-hr-fasttrack.xyz/jobs/ai-assistant',
                  companyUrl: 'http://vertex-hr-fasttrack.xyz/apply',
                  recruiterEmail: 'hr.vertex.jobs@gmail.com',
                  offeredSalary: '$160,000/yr for 2 hours/day',
                  jobDescription: 'URGENT HIRING!! No interview required! Guaranteed $160,000/yr! We will email a mobile check for our approved vendor.',
                  recruiterMessage: 'Message Telegram @vertex_hr_instant and send a refundable $199 fee via Zelle with bank routing number.',
                })}
                className="text-[11px] font-semibold text-[#0f766e] hover:underline"
              >
                Load Scam Sample
              </button>
            </div>
            <form onSubmit={handleScan} className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#2c383b]">JD (Job Description) *</label>
                <textarea required rows={4} placeholder="Paste full job description..." value={scanForm.jobDescription} onChange={(e) => setScanForm({ ...scanForm, jobDescription: e.target.value })} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#2c383b]">Job Link *</label>
                <input required placeholder="https://..." value={scanForm.jobUrl} onChange={(e) => setScanForm({ ...scanForm, jobUrl: e.target.value })} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#2c383b]">Company Link *</label>
                <input required placeholder="https://company.com" value={scanForm.companyUrl} onChange={(e) => setScanForm({ ...scanForm, companyUrl: e.target.value })} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#2c383b]">Company Email *</label>
                <input required type="email" placeholder="hr@company.com" value={scanForm.recruiterEmail} onChange={(e) => setScanForm({ ...scanForm, recruiterEmail: e.target.value })} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input placeholder="Company Name (optional)" value={scanForm.companyName} onChange={(e) => setScanForm({ ...scanForm, companyName: e.target.value })} className="rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
                <input placeholder="Job Title (optional)" value={scanForm.jobTitle} onChange={(e) => setScanForm({ ...scanForm, jobTitle: e.target.value })} className="rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
              </div>
              <button disabled={busy} className="w-full rounded-lg bg-[#0f171a] py-2.5 text-xs font-semibold text-white hover:bg-[#1e2c31]">
                {busy ? 'Investigating...' : 'Check Risk & Run Forensic Scan'}
              </button>
            </form>
          </Card>

          <div className="space-y-4 lg:col-span-7">
            {activeReport && (
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Badge tone={activeReport.riskScore >= 45 ? 'crimson' : activeReport.riskScore >= 20 ? 'amber' : 'teal'}>
                      {activeReport.riskScore >= 45 ? <ShieldAlert className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                      {activeReport.verdict}
                    </Badge>
                    <h3 className="mt-1.5 text-lg font-bold text-[#11181a]">{activeReport.companyName}</h3>
                    <div className="text-xs text-[#5c6a6e]">{activeReport.jobTitle} · {activeReport.recruiterEmail}</div>
                  </div>
                  <ScoreRing score={activeReport.riskScore} size={82} stroke={8} mode="risk" label="Risk Score" />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {(activeReport.checks || []).map((c, i) => (
                    <div key={i} className="flex items-start gap-2 rounded-lg border border-[#eef0eb] bg-[#fafbf9] p-2.5 text-xs">
                      {c.status === 'pass' ? <CheckCircle2 className="h-4 w-4 text-[#0f766e] shrink-0" /> : c.status === 'warn' ? <AlertTriangle className="h-4 w-4 text-[#d97706] shrink-0" /> : <XCircle className="h-4 w-4 text-[#be123c] shrink-0" />}
                      <div><div className="font-semibold">{c.name}</div><div className="text-[11px] text-[#5c6a6e]">{c.detail}</div></div>
                    </div>
                  ))}
                </div>

                {(activeReport.redFlags || []).map((rf, i) => (
                  <div key={i} className="rounded-lg border border-[#f4c0cb] bg-[#fdecef]/70 p-3 text-xs">
                    <div className="flex justify-between gap-2"><strong className="text-[#881337]">{rf.title}</strong><Badge tone="crimson">{rf.severity}</Badge></div>
                    <p className="text-[#6b1429] mt-0.5">{rf.explanation}</p>
                    {rf.evidence && <span className="mt-1 inline-block rounded bg-white px-2 py-0.5 font-mono text-[10px] border border-[#f4c0cb]">“{rf.evidence}”</span>}
                  </div>
                ))}
              </Card>
            )}

            <Card className="p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-[#5c6a6e] mb-2">Investigation History ({reports.length})</h4>
              <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                {reports.map((r) => (
                  <button key={r.id} onClick={() => setActiveReport(r)} className="w-full flex items-center justify-between rounded-lg border border-[#eef0eb] px-3 py-2 text-xs hover:bg-[#fafbf9]">
                    <span className="font-semibold truncate">{r.companyName} — {r.jobTitle}</span>
                    <Badge tone={r.riskScore >= 45 ? 'crimson' : r.riskScore >= 20 ? 'amber' : 'teal'}>Risk {r.riskScore}</Badge>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
