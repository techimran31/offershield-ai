import React, { useRef, useState } from 'react';
import { Linkedin, UploadCloud, Search, Sparkles, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import { Badge, Card, PageHeader, ScoreRing } from '../components/UI';
import { api } from '../api';

const POPULAR_ROLES = [
  'AI Engineer',
  'Gen AI Engineer',
  'Agentic AI Engineer',
  'Full-Stack Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'Data Engineer',
  'DevOps / Platform Engineer',
];

export default function LinkedInAnalyzer({ user, onToast }) {
  const fileRef = useRef(null);
  const [roleSearch, setRoleSearch] = useState(user?.preferences?.targetRoles?.[0] || user?.headline || 'AI Engineer');
  const [popularRole, setPopularRole] = useState('AI Engineer');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [pdfFile, setPdfFile] = useState(null);
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!linkedinUrl.trim() && !pdfFile) {
      onToast('Enter your LinkedIn Profile Link or upload your LinkedIn Profile PDF.', 'err');
      return;
    }
    const effectiveRole = roleSearch.trim() || popularRole;
    setBusy(true);
    try {
      const res = await api.analyzeLinkedIn(effectiveRole, linkedinUrl, pdfFile);
      setReport(res);
      onToast(`LinkedIn Report ready: ${res.score}/100 for ${res.targetRole}`);
    } catch (err) {
      onToast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="LinkedIn Analyzer"
        description="Select a target role, enter your LinkedIn profile link, upload your LinkedIn PDF, and get actionable update recommendations."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Select Target Role (Popular Roles)</label>
              <select
                value={popularRole}
                onChange={(e) => {
                  setPopularRole(e.target.value);
                  setRoleSearch(e.target.value);
                }}
                className="w-full rounded-lg border border-[#d4dad0] bg-white px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
              >
                {POPULAR_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Search / Custom Target Role</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#7a868a]" />
                <input
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="Search or type target role..."
                  className="w-full rounded-lg border border-[#d4dad0] pl-8 pr-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">
                LinkedIn Profile Link <span className="font-normal text-[#5c6a6e]">(Optional if PDF uploaded)</span>
              </label>
              <div className="relative">
                <Linkedin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#0a66c2]" />
                <input
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/in/your-handle"
                  className="w-full rounded-lg border border-[#d4dad0] pl-8 pr-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-[#e1e5dd]" />
              <span className="mx-3 shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#7a868a]">OR</span>
              <div className="flex-grow border-t border-[#e1e5dd]" />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2c383b]">
                Upload LinkedIn Profile PDF <span className="font-normal text-[#5c6a6e]">(Optional)</span>
              </label>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.docx"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center rounded-xl border-2 border-dashed border-[#c7cec2] bg-[#fafbf9] p-5 hover:border-[#0f766e]"
              >
                <UploadCloud className="h-6 w-6 text-[#0f766e] mb-1" />
                <span className="text-xs font-semibold">{pdfFile ? pdfFile.name : 'Upload LinkedIn Profile PDF'}</span>
                <span className="text-[11px] text-[#5c6a6e]">On LinkedIn: Profile → Resources/More → Save to PDF</span>
              </button>
              {pdfFile && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#0f5f59]">
                  <FileText className="h-3.5 w-3.5" /> Ready: {pdfFile.name}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" /> {busy ? 'Analyzing LinkedIn Profile...' : 'Analyze LinkedIn Profile'}
            </button>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#11181a]">Get Your Report</h3>
            {report && <Badge tone="teal">{report.targetRole}</Badge>}
          </div>

          {report ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-5 rounded-xl border border-[#eef0eb] bg-[#fafbf9] p-4">
                <ScoreRing score={report.score} size={86} stroke={8} label="Profile Score" />
                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <div className="text-sm font-bold text-[#11181a]">LinkedIn Readiness for {report.targetRole}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(report.matchedKeywords || []).map((k) => <Badge key={k} tone="teal">{k}</Badge>)}
                    {(report.missingKeywords || []).map((k) => <Badge key={k} tone="amber">{k} (missing)</Badge>)}
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {(report.sections || []).map((sec, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-lg border border-[#eef0eb] bg-white p-3 text-xs">
                    {sec.status === 'pass' ? <CheckCircle2 className="h-4 w-4 text-[#0f766e] shrink-0" /> : <AlertTriangle className="h-4 w-4 text-[#d97706] shrink-0" />}
                    <div>
                      <div className="font-semibold text-[#11181a]">{sec.name}</div>
                      <div className="text-[11px] text-[#5c6a6e]">{sec.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#eef0eb] pt-4">
                <h4 className="text-sm font-bold text-[#11181a]">What to Update in Your LinkedIn Profile</h4>
                {(report.suggestions || []).map((s, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-lg border border-[#b7e0da] bg-[#e6f4f2]/40 p-3 text-xs text-[#11181a]">
                    <Sparkles className="h-4 w-4 text-[#0f766e] shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#d4dad0] bg-[#fafbf9] p-10 text-center text-xs text-[#5c6a6e]">
              Select your target role, add your LinkedIn link or PDF, and click <strong>Analyze LinkedIn Profile</strong> to generate your report.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
