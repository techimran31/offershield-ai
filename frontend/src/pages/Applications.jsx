import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, CheckCircle2, ShieldCheck, ShieldAlert, Download, Trash2, Search, ExternalLink, ChevronDown } from 'lucide-react';
import { Badge, Card, Modal, PageHeader, ScoreRing } from '../components/UI';
import { api } from '../api';

const JOB_TITLES = [
  'All Roles',
  'AI Engineer',
  'Gen AI Engineer',
  'Agentic AI Engineer',
  'Full-Stack Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'Data Engineer',
  'DevOps / Platform Engineer',
];

export default function Applications({ embedded = false, searchedJobs = [], onSearchedJobs, pendingJobId, onClearPending, onVerifyJob, onRefresh, onToast }) {
  const [apps, setApps] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [genJobId, setGenJobId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [popularRole, setPopularRole] = useState('All Roles');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');
  const roleMenuRef = useRef(null);
  const [searching, setSearching] = useState(false);
  const [tone, setTone] = useState('Confident');
  const [tab, setTab] = useState('resume');
  const [resumeDraft, setResumeDraft] = useState('');
  const [coverDraft, setCoverDraft] = useState('');
  const [qaDraft, setQaDraft] = useState([]);
  const [showApprove, setShowApprove] = useState(false);
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const [notes, setNotes] = useState('');

  const selected = apps.find((a) => a.id === selectedId) || null;

  async function load(focusId) {
    const [aRes, jRes] = await Promise.all([api.getApplications(), api.getJobs()]);
    setApps(aRes.applications || []);
    setJobs(jRes.jobs || []);
    if (!genJobId && jRes.jobs?.[0]) setGenJobId(jRes.jobs[0].id);
    setSelectedId(focusId || selectedId || aRes.applications?.[0]?.id || null);
  }

  useEffect(() => { load().catch((e) => onToast(e.message, 'err')); }, []);
  useEffect(() => {
    function handleOutsideClick(e) {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target)) {
        setRoleMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);
  useEffect(() => {
    if (pendingJobId) {
      setGenJobId(pendingJobId);
      handlePrepare(pendingJobId, tone);
      onClearPending();
    }
  }, [pendingJobId]);

  useEffect(() => {
    if (!selected) return;
    setResumeDraft(selected.tailoredResumeMd || '');
    setCoverDraft(selected.coverLetterText || '');
    setQaDraft(selected.qaResponses || []);
  }, [selected?.id, selected?.updatedAt]);

  async function handleSearchJobs(e) {
    if (e) e.preventDefault();
    setSearching(true);
    try {
      const res = await api.searchJobSources({
        query: searchQuery.trim(),
        role: popularRole === 'All Roles' ? '' : popularRole,
      });
      const found = res.jobs || [];
      onSearchedJobs?.(found);
      if (found[0]) setGenJobId(found[0].id);
      await load();
      onToast(`Found ${found.length} jobs across LinkedIn, Indeed, Naukri & more.`);
    } catch (err) {
      onToast(err.message, 'err');
    } finally {
      setSearching(false);
    }
  }

  async function handlePrepare(jobId = genJobId, t = tone) {
    if (!jobId) return;
    try {
      const res = await api.prepareApplication(jobId, t);
      await load(res.application.id);
      await onRefresh();
      onToast(`Application Agent prepared package for ${res.application.job?.company}.`);
    } catch (e) { onToast(e.message, 'err'); }
  }

  async function handleSave() {
    if (!selected) return;
    await api.updateApplication(selected.id, { tailoredResumeMd: resumeDraft, coverLetterText: coverDraft, qaResponses: qaDraft });
    await load(selected.id);
    onToast('Draft saved.');
  }

  async function handleApprove() {
    if (!selected) return;
    await api.updateApplication(selected.id, { tailoredResumeMd: resumeDraft, coverLetterText: coverDraft, qaResponses: qaDraft });
    await api.approveApplication(selected.id, notes);
    setShowApprove(false); setC1(false); setC2(false); setNotes('');
    await load(selected.id);
    await onRefresh();
    onToast('Approved & recorded as submitted!');
  }

  function downloadText(content, filename) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          code="Module 4 · Application Agent"
          title="AI Job Application Assistant"
          description="Prepare tailored resumes, cover letters, and Q&A — every submission requires your explicit approval."
        />
      )}

      <Card className="p-4 space-y-3">
        <form onSubmit={handleSearchJobs} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1 block text-[11px] font-semibold text-[#5c6a6e]">Select Target Job</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#7a868a]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g., AI Engineer, RAG, React..."
                className="w-full rounded-lg border border-[#d4dad0] pl-8 pr-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
              />
            </div>
          </div>
          <div className="min-w-[220px] relative" ref={roleMenuRef}>
            <label className="mb-1 block text-[11px] font-semibold text-[#5c6a6e]">Select Job Title</label>
            <button
              type="button"
              onClick={() => setRoleMenuOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#d4dad0] bg-white px-3 py-2 text-xs text-left text-[#11181a] hover:border-[#0f766e]"
            >
              <span className="truncate">{popularRole}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#5c6a6e]" />
            </button>
            {roleMenuOpen && (
              <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border border-[#d4dad0] bg-white p-2 shadow-lg space-y-1.5">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#7a868a]" />
                  <input
                    autoFocus
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    placeholder="Search job title..."
                    className="w-full rounded-lg border border-[#d4dad0] pl-8 pr-2.5 py-1.5 text-xs focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <div className="max-h-48 overflow-y-auto space-y-0.5">
                  {JOB_TITLES.filter((t) => t.toLowerCase().includes(roleFilter.trim().toLowerCase())).map((title) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => {
                        setPopularRole(title);
                        if (title !== 'All Roles' && !searchQuery) setSearchQuery(title);
                        setRoleMenuOpen(false);
                        setRoleFilter('');
                      }}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        popularRole === title ? 'bg-[#e6f4f2] font-semibold text-[#0f5f59]' : 'text-[#2c383b] hover:bg-[#fafbf9]'
                      }`}
                    >
                      {title}
                    </button>
                  ))}
                  {roleFilter.trim() && !JOB_TITLES.some((t) => t.toLowerCase() === roleFilter.trim().toLowerCase()) && (
                    <button
                      type="button"
                      onClick={() => {
                        const customTitle = roleFilter.trim();
                        setPopularRole(customTitle);
                        if (!searchQuery) setSearchQuery(customTitle);
                        setRoleMenuOpen(false);
                        setRoleFilter('');
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#0f766e] hover:bg-[#e6f4f2]"
                    >
                      Use "{roleFilter.trim()}"
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f171a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e2c31] disabled:opacity-60"
          >
            <Search className="h-3.5 w-3.5" /> {searching ? 'Searching...' : 'Search Jobs'}
          </button>
        </form>
      </Card>

      {searchedJobs.length > 0 && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-[#5c6a6e]">
              Search Results ({searchedJobs.length}) · Sources: LinkedIn, Indeed, Naukri, Glassdoor, Wellfound
            </h3>
            <button onClick={() => onSearchedJobs?.([])} className="text-xs font-semibold text-[#5c6a6e] hover:text-[#11181a]">Hide</button>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {searchedJobs.map((j) => (
              <div key={j.id} className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3.5 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge tone="blue">{j.source || 'Direct'}</Badge>
                    <Badge tone="teal">{j.match?.overallScore ?? 0}% Match</Badge>
                  </div>
                  <div className="text-sm font-bold text-[#11181a]">{j.title}</div>
                  <div className="text-xs text-[#5c6a6e]">{j.company} · {j.location}</div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#eef0eb]">
                  {j.url ? (
                    <a
                      href={j.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0d645d]"
                    >
                      <ExternalLink className="h-3 w-3" /> Apply
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setGenJobId(j.id); handlePrepare(j.id, tone); }}
                      className="rounded-lg bg-[#0f766e] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0d645d]"
                    >
                      Apply
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onVerifyJob?.(j)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#f4c0cb] bg-[#fdecef] px-3 py-1.5 text-[11px] font-semibold text-[#a61b39] hover:bg-[#fbd9e0]"
                  >
                    <ShieldAlert className="h-3 w-3" /> Verify
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-4">
          {apps.map((a) => (
            <button key={a.id} onClick={() => setSelectedId(a.id)} className={`w-full rounded-xl border p-4 text-left ${a.id === selectedId ? 'border-[#0f766e] bg-[#e6f4f2]/50' : 'border-[#e1e5dd] bg-white'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{a.job?.title}</div>
                  <div className="text-xs text-[#5c6a6e]">{a.job?.company}</div>
                </div>
                <Badge tone={a.userApproved ? 'teal' : 'amber'}>{a.status === 'drafted' ? 'Review' : a.status}</Badge>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8">
          {selected && (
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge tone={selected.userApproved ? 'teal' : 'amber'}>{selected.userApproved ? 'Approved & Submitted' : 'Human Approval Required'}</Badge>
                  <h2 className="mt-1 text-lg font-bold">{selected.job?.title} — {selected.job?.company}</h2>
                  <p className="text-xs text-[#5c6a6e]">Keyword Coverage: <strong>{selected.atsCoverage?.coveragePercent ?? 0}%</strong></p>
                </div>
                <ScoreRing score={selected.matchScore} size={68} stroke={6} />
              </div>

              <div className="flex gap-1.5 border-b border-[#e1e5dd] pb-2">
                {[['resume', 'Tailored Resume'], ['cover', 'Cover Letter'], ['qa', 'Q&A Responses']].map(([k, l]) => (
                  <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === k ? 'bg-[#0f171a] text-white' : 'text-[#5c6a6e]'}`}>{l}</button>
                ))}
              </div>

              {tab === 'resume' && <textarea rows={14} value={resumeDraft} onChange={(e) => setResumeDraft(e.target.value)} className="w-full rounded-xl border border-[#d4dad0] bg-[#fafbf9] p-3 font-mono text-xs" />}
              {tab === 'cover' && <textarea rows={12} value={coverDraft} onChange={(e) => setCoverDraft(e.target.value)} className="w-full rounded-xl border border-[#d4dad0] bg-[#fafbf9] p-3 text-sm" />}
              {tab === 'qa' && qaDraft.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="text-xs font-bold">{item.question}</div>
                  <textarea rows={2} value={item.answer} onChange={(e) => setQaDraft((p) => p.map((x, i) => i === idx ? { ...x, answer: e.target.value } : x))} className="w-full rounded-lg border border-[#d4dad0] p-2 text-xs" />
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef0eb] pt-3">
                <div className="flex gap-2">
                  <button onClick={handleSave} className="rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs font-semibold">Save Draft</button>
                  <button onClick={() => downloadText(tab === 'cover' ? coverDraft : resumeDraft, `${selected.job?.company || 'job'}_${tab}.md`)} className="inline-flex items-center gap-1 rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs font-semibold"><Download className="h-3.5 w-3.5" /> Export</button>
                  <button onClick={async () => { await api.deleteApplication(selected.id); setSelectedId(null); await load(); await onRefresh(); }} className="rounded-lg p-1.5 text-[#a61b39] hover:bg-[#fdecef]"><Trash2 className="h-4 w-4" /></button>
                </div>
                {selected.userApproved ? (
                  <Badge tone="teal" className="px-3 py-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Approved & Tracked</Badge>
                ) : (
                  <button onClick={() => setShowApprove(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white">
                    <ShieldCheck className="h-4 w-4" /> Review & Approve Submission
                  </button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal open={showApprove} onClose={() => setShowApprove(false)} title="Explicit Human Approval Gate" subtitle="OfferShield AI never submits without your confirmation.">
        <div className="space-y-3">
          <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={c1} onChange={(e) => setC1(e.target.checked)} className="mt-0.5 accent-[#0f766e]" /> Resume dates, metrics, and skills are truthful and accurate.</label>
          <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={c2} onChange={(e) => setC2(e.target.checked)} className="mt-0.5 accent-[#0f766e]" /> I reviewed the cover letter, Q&A answers, and company legitimacy.</label>
          <input placeholder="Optional notes..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowApprove(false)} className="rounded-lg border border-[#d4dad0] px-3 py-2 text-xs font-semibold">Cancel</button>
            <button disabled={!c1 || !c2} onClick={handleApprove} className="rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">Approve & Submit</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
