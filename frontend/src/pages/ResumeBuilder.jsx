import React, { useEffect, useState } from 'react';
import { Download, Sparkles, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { Badge, Card, PageHeader, ScoreRing } from '../components/UI';
import { api } from '../api';

export default function ResumeBuilder({ user, profile, onToast }) {
  const [targetRole, setTargetRole] = useState('');
  const [fullName, setFullName] = useState('');
  const [education, setEducation] = useState('');
  const [skills, setSkills] = useState('');
  const [projects, setProjects] = useState('');
  const [certifications, setCertifications] = useState('');
  const [experience, setExperience] = useState('');
  const [achievements, setAchievements] = useState('');

  const [atsResult, setAtsResult] = useState(null);
  const [busy, setBusy] = useState(false);

  function loadFromProfile() {
    if (!user && !profile) return;
    setTargetRole(user?.preferences?.targetRoles?.[0] || user?.headline || 'AI Engineer');
    setFullName(user?.fullName || '');

    const eduList = (profile?.education || []).map((ed) => `${ed.degree} — ${ed.institution} (${ed.period})`).join('\n');
    setEducation(eduList);

    const skillList = (profile?.skills || []).map((s) => s.name).join(', ');
    setSkills(skillList);

    const customProjs = (user?.preferences?.customProjects || []).map((p) =>
      `${p.name}${p.demoUrl ? ` (${p.demoUrl})` : ''}: ${p.description || ''}`
    );
    const parsedProjs = (profile?.projects || []).map((p) => `${p.name}: ${p.description || ''}`);
    setProjects([...customProjs, ...parsedProjs].filter(Boolean).join('\n'));

    const certList = (profile?.certifications || []).map((c) => `${c.name} — ${c.issuer} ${c.year || ''}`.trim()).join('\n');
    setCertifications(certList);

    const expObj = user?.preferences?.experienceDetailsObj;
    const expStr = expObj && (expObj.company !== 'NA' || expObj.jobRole !== 'NA')
      ? `${expObj.jobRole} at ${expObj.company} (${expObj.experience})`
      : (profile?.experience || []).map((e) => `${e.role} — ${e.company} (${e.period})\n${(e.highlights || []).map((h) => `• ${h}`).join('\n')}`).join('\n\n');
    setExperience(expStr || '');

    setAchievements(user?.preferences?.achievements || '');
  }

  useEffect(() => {
    loadFromProfile();
  }, [user?.id]);

  async function runAtsCheck() {
    setBusy(true);
    try {
      const res = await api.checkResumeBuilderAts({
        targetRole,
        fullName,
        education,
        skills,
        projects,
        certifications,
        experience,
        achievements,
      });
      setAtsResult(res);
      onToast(`ATS Score: ${res.atsScore}/100`);
    } catch (err) {
      onToast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  const formattedResume = [
    `${fullName || 'Candidate Name'}`,
    `${targetRole || 'Target Role'}`,
    user?.email ? `${user.email}${user?.phone ? ` · ${user.phone}` : ''}${user?.location ? ` · ${user.location}` : ''}` : '',
    '',
    'SKILLS',
    skills || '—',
    '',
    experience.trim() ? `EXPERIENCE (OPTIONAL)\n${experience.trim()}\n` : '',
    'PROJECTS',
    projects || '—',
    '',
    'EDUCATION',
    education || '—',
    '',
    certifications.trim() ? `CERTIFICATIONS\n${certifications.trim()}\n` : '',
    achievements.trim() ? `ACHIEVEMENTS (OPTIONAL)\n${achievements.trim()}\n` : '',
  ].filter((line) => line !== '').join('\n');

  function downloadResume() {
    const blob = new Blob([formattedResume], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fullName || 'Resume').replace(/\s+/g, '_')}_Resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Builder"
        description="Auto-filled from your profile. Edit any field freely, run the ATS Score Checker, and get targeted resume suggestions."
        actions={
          <div className="flex gap-2">
            <button onClick={loadFromProfile} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4dad0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#fafbf9]">
              <RotateCcw className="h-3.5 w-3.5" /> Sync from Profile
            </button>
            <button onClick={downloadResume} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4dad0] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#fafbf9]">
              <Download className="h-3.5 w-3.5" /> Download Resume
            </button>
            <button onClick={runAtsCheck} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60">
              <Sparkles className="h-3.5 w-3.5" /> {busy ? 'Checking...' : 'ATS Score Checker'}
            </button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 space-y-4 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Target Role</label>
              <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g., AI Engineer" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Education</label>
            <textarea rows={2} value={education} onChange={(e) => setEducation(e.target.value)} placeholder="B.Tech in Computer Science — University (2021-2025)" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Skills</label>
            <textarea rows={2} value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Python, PyTorch, LangChain, React, FastAPI, Docker..." className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Projects</label>
            <textarea rows={4} value={projects} onChange={(e) => setProjects(e.target.value)} placeholder="Project Name: Description, tech stack, and measurable impact..." className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Certifications</label>
            <textarea rows={2} value={certifications} onChange={(e) => setCertifications(e.target.value)} placeholder="AWS Certified Cloud Practitioner, DeepLearning.AI..." className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Experience <span className="font-normal text-[#5c6a6e]">(Optional)</span></label>
            <textarea rows={3} value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="Optional — leave blank or add role, company, duration & impact..." className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Achievements <span className="font-normal text-[#5c6a6e]">(Optional)</span></label>
            <textarea rows={2} value={achievements} onChange={(e) => setAchievements(e.target.value)} placeholder="Optional — hackathon wins, publications, awards..." className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none" />
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-5">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#11181a]">ATS Score Checker</h3>
              <button onClick={runAtsCheck} disabled={busy} className="rounded-lg bg-[#0f171a] px-3 py-1.5 text-[11px] font-semibold text-white">
                {busy ? 'Scoring...' : 'Check ATS'}
              </button>
            </div>

            {atsResult ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <ScoreRing score={atsResult.atsScore} size={82} stroke={8} label="ATS Score" />
                  <div className="text-xs text-[#5c6a6e]">
                    Evaluated for <strong className="text-[#11181a]">{targetRole || 'General Role'}</strong>.
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-[#2c383b] mb-1.5">Matched Keywords</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsResult.matchedKeywords || []).map((k) => <Badge key={k} tone="teal">{k}</Badge>)}
                  </div>
                </div>

                {(atsResult.missingKeywords || []).length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold text-[#2c383b] mb-1.5">Missing Keywords</div>
                    <div className="flex flex-wrap gap-1.5">
                      {atsResult.missingKeywords.map((k) => <Badge key={k} tone="amber">{k}</Badge>)}
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t border-[#eef0eb] pt-3">
                  <div className="text-xs font-bold text-[#11181a]">What to Update in Your Resume</div>
                  {(atsResult.suggestions || []).map((s, i) => (
                    <div key={i} className="flex items-start gap-2 rounded-lg border border-[#eef0eb] bg-[#fafbf9] p-2.5 text-xs text-[#3d4a4e]">
                      {atsResult.atsScore >= 80 ? <CheckCircle2 className="h-4 w-4 text-[#0f766e] shrink-0 mt-0.5" /> : <AlertTriangle className="h-4 w-4 text-[#d97706] shrink-0 mt-0.5" />}
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#5c6a6e]">Click <strong>ATS Score Checker</strong> to score your resume and get tailored update suggestions.</p>
            )}
          </Card>

          <Card className="p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#11181a]">Live Resume Preview</h3>
            <pre className="whitespace-pre-wrap rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-4 font-mono text-[11px] text-[#2c383b] max-h-[380px] overflow-y-auto">
              {formattedResume}
            </pre>
          </Card>
        </div>
      </div>
    </div>
  );
}
