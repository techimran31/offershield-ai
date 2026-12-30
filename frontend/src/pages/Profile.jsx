import React, { useEffect, useRef, useState } from 'react';
import { UploadCloud, Github, Linkedin, Globe, ExternalLink, Plus, Save, Trash2, Award } from 'lucide-react';
import { Badge, Card, PageHeader } from '../components/UI';
import { api } from '../api';

export default function Profile({ user, profile, onRefresh, onToast }) {
  const fileRef = useRef(null);
  const [tab, setTab] = useState('profile');
  const [busy, setBusy] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [targetRoles, setTargetRoles] = useState('');
  const [workModes, setWorkModes] = useState(['Remote', 'Hybrid']);
  const [salaryMin, setSalaryMin] = useState(120000);
  const [expLevel, setExpLevel] = useState('Mid-Level');

  const [resumeText, setResumeText] = useState('');
  const [ghUser, setGhUser] = useState('');
  const [liUrl, setLiUrl] = useState('');
  const [liSummary, setLiSummary] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newLevel, setNewLevel] = useState('Intermediate');
  const [expCompany, setExpCompany] = useState('NA');
  const [expYears, setExpYears] = useState('NA');
  const [expRole, setExpRole] = useState('NA');
  const [customProjects, setCustomProjects] = useState([]);
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDemoUrl, setProjDemoUrl] = useState('');
  const [customCerts, setCustomCerts] = useState([]);
  const [certName, setCertName] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certYear, setCertYear] = useState('');
  const [certVerifyUrl, setCertVerifyUrl] = useState('');

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setLocation(user.location || '');
    setHeadline(user.headline || '');
    setBio(user.bio || '');
    setTargetRoles((user.preferences?.targetRoles || []).join(', '));
    setWorkModes(user.preferences?.workModes || ['Remote', 'Hybrid']);
    setSalaryMin(user.preferences?.salaryMin || 100000);
    setExpLevel(user.preferences?.experienceLevel || 'Mid-Level');
    setResumeText(user.resumeText || '');
    setGhUser(user.githubUsername || '');
    setLiUrl(user.linkedinUrl || '');
    setLiSummary(user.linkedinData?.importedSummary || '');
    setPortfolioUrl(user.portfolioUrl || '');
    const expObj = user.preferences?.experienceDetailsObj;
    setExpCompany(expObj?.company || 'NA');
    setExpYears(expObj?.experience || 'NA');
    setExpRole(expObj?.jobRole || 'NA');
    setCustomProjects(user.preferences?.customProjects || []);
    setCustomCerts(user.preferences?.customCertifications || []);
  }, [user]);

  async function saveProfile() {
    setBusy('save');
    try {
      await api.updateProfile({
        fullName, email, phone, location, headline, bio, portfolioUrl,
        preferences: {
          ...user?.preferences,
          targetRoles: targetRoles.split(',').map((s) => s.trim()).filter(Boolean),
          workModes,
          salaryMin: Number(salaryMin),
          experienceLevel: expLevel,
        },
      });
      await onRefresh();
      onToast('Profile Agent updated details & re-ran analysis.');
    } catch (e) { onToast(e.message, 'err'); } finally { setBusy(''); }
  }

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy('upload');
    try {
      const res = await api.uploadResume(file);
      setResumeText(res.user.resumeText);
      await onRefresh();
      onToast(`Resume Agent parsed "${file.name}" (ATS ${res.profile.atsScore}/100).`);
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function parseText() {
    setBusy('parse');
    try {
      const res = await api.saveResumeText(resumeText, user?.resumeFilename || 'Pasted_Resume.txt');
      await onRefresh();
      onToast(`Resume Agent extracted ${res.profile.skills.length} skills.`);
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function syncGH() {
    setBusy('gh');
    try {
      const res = await api.connectGitHub(ghUser);
      await onRefresh();
      onToast(`GitHub Agent synced @${res.github.username} (${res.github.source}).`);
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function syncLI() {
    setBusy('li');
    try {
      await api.connectLinkedIn({ url: liUrl, importedSummary: liSummary });
      await onRefresh();
      onToast('LinkedIn Agent processed profile data.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function savePortfolioLink() {
    setBusy('portfolio');
    try {
      const res = await api.savePortfolio(portfolioUrl);
      setPortfolioUrl(res.portfolioUrl || '');
      await onRefresh();
      onToast(res.portfolioUrl ? 'Portfolio link saved (included in tailored resumes).' : 'Portfolio link removed.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function addSkill() {
    if (!newSkill.trim()) return;
    try {
      await api.addSkill(newSkill.trim(), newLevel, newLevel);
      setNewSkill('');
      await onRefresh();
      onToast('Skill added & gap matrix updated.');
    } catch (err) { onToast(err.message, 'err'); }
  }

  async function saveExperienceDetails() {
    setBusy('exp');
    try {
      const company = expCompany.trim() || 'NA';
      const experience = expYears.trim() || 'NA';
      const jobRole = expRole.trim() || 'NA';
      setExpCompany(company);
      setExpYears(experience);
      setExpRole(jobRole);
      const summary = company === 'NA' && experience === 'NA' && jobRole === 'NA'
        ? 'NA'
        : `${jobRole} at ${company} (${experience})`;
      await api.updateProfile({
        preferences: {
          ...user?.preferences,
          experienceDetails: summary,
          experienceDetailsObj: { company, experience, jobRole },
          customProjects,
        },
      });
      await onRefresh();
      onToast('Experience details saved.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function addCustomProject() {
    if (!projName.trim() && !projDesc.trim()) {
      onToast('Enter a project name or details first.', 'err');
      return;
    }
    setBusy('proj');
    try {
      let demoUrl = projDemoUrl.trim();
      if (demoUrl && !/^https?:\/\//i.test(demoUrl)) {
        demoUrl = `https://${demoUrl}`;
      }
      const next = [
        ...customProjects,
        {
          name: projName.trim() || 'Untitled Project',
          description: projDesc.trim(),
          demoUrl,
        },
      ];
      setCustomProjects(next);
      setProjName('');
      setProjDesc('');
      setProjDemoUrl('');
      await api.updateProfile({
        preferences: {
          ...user?.preferences,
          experienceDetailsObj: {
            company: expCompany.trim() || 'NA',
            experience: expYears.trim() || 'NA',
            jobRole: expRole.trim() || 'NA',
          },
          customProjects: next,
        },
      });
      await onRefresh();
      onToast('Project details saved.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function removeCustomProject(idx) {
    setBusy('proj');
    try {
      const next = customProjects.filter((_, i) => i !== idx);
      setCustomProjects(next);
      await api.updateProfile({
        preferences: {
          ...user?.preferences,
          experienceDetailsObj: {
            company: expCompany.trim() || 'NA',
            experience: expYears.trim() || 'NA',
            jobRole: expRole.trim() || 'NA',
          },
          customProjects: next,
        },
      });
      await onRefresh();
      onToast('Project removed.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function addCustomCert() {
    if (!certName.trim()) {
      onToast('Enter a certification name first.', 'err');
      return;
    }
    setBusy('cert');
    try {
      let verificationUrl = certVerifyUrl.trim();
      if (verificationUrl && !/^https?:\/\//i.test(verificationUrl)) {
        verificationUrl = `https://${verificationUrl}`;
      }
      const next = [
        ...customCerts,
        {
          name: certName.trim(),
          issuer: certIssuer.trim(),
          year: certYear.trim(),
          verificationUrl,
        },
      ];
      setCustomCerts(next);
      setCertName('');
      setCertIssuer('');
      setCertYear('');
      setCertVerifyUrl('');
      await api.updateProfile({
        preferences: {
          ...user?.preferences,
          customCertifications: next,
        },
      });
      await onRefresh();
      onToast('Certification added.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  async function removeCustomCert(idx) {
    setBusy('cert');
    try {
      const next = customCerts.filter((_, i) => i !== idx);
      setCustomCerts(next);
      await api.updateProfile({
        preferences: {
          ...user?.preferences,
          customCertifications: next,
        },
      });
      await onRefresh();
      onToast('Certification removed.');
    } catch (err) { onToast(err.message, 'err'); } finally { setBusy(''); }
  }

  const groupedSkills = (profile?.skills || []).reduce((acc, s) => {
    const level = s.proficiency || 'Intermediate';
    (acc[level] = acc[level] || []).push(s);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Profile & Intelligence"
        description="Manage registration details, upload resumes, sync GitHub & LinkedIn, and inspect extracted skills, experience, projects, certs & missing gaps."
      />

      <div className="flex flex-wrap gap-1.5 border-b border-[#e1e5dd] pb-2">
        {[
          ['profile', 'Personal Details'],
          ['resume', 'Resume Upload & Social Links'],
          ['skills', `Skills (${profile?.skills?.length ?? 0})`],
          ['history', 'Experience & Projects (optional)'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${tab === id ? 'bg-[#0f171a] text-white' : 'text-[#5c6a6e] hover:bg-white'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <Card className="p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-semibold">Full Name</label><input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
            <div><label className="mb-1 block text-xs font-semibold">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
            <div><label className="mb-1 block text-xs font-semibold">Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
            <div><label className="mb-1 block text-xs font-semibold">Location</label><input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
          </div>
          <div><label className="mb-1 block text-xs font-semibold">Headline</label><input value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block text-xs font-semibold">Portfolio Website <span className="font-normal text-[#5c6a6e]">(Optional)</span></label><input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://yourportfolio.dev" className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block text-xs font-semibold">Career Bio</label><textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3"><label className="mb-1 block text-xs font-semibold">Target Roles (comma-separated)</label><input value={targetRoles} onChange={(e) => setTargetRoles(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-sm" /></div>
            <div><label className="mb-1 block text-xs font-semibold">Experience Level</label><select value={expLevel} onChange={(e) => setExpLevel(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] bg-white px-3 py-2 text-sm"><option>Entry-Level</option><option>Mid-Level</option><option>Senior</option><option>Lead / Staff</option></select></div>
            <div><label className="mb-1 block text-xs font-semibold">Min Salary (INR)</label><input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 font-mono text-sm" /></div>
            <div><label className="mb-1 block text-xs font-semibold">Work Modes</label><div className="flex gap-1.5 pt-1">{['Remote', 'Hybrid', 'Onsite'].map((m) => <button type="button" key={m} onClick={() => setWorkModes((p) => p.includes(m) ? p.filter((x) => x !== m) : [...p, m])} className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${workModes.includes(m) ? 'border-[#0f766e] bg-[#e6f4f2] text-[#0f5f59]' : 'border-[#d4dad0]'}`}>{m}</button>)}</div></div>
          </div>
          <button onClick={saveProfile} disabled={busy === 'save'} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> {busy === 'save' ? 'Saving...' : 'Save Profile'}
          </button>
        </Card>
      )}

      {tab === 'resume' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#11181a]">Resume Agent · Upload or Paste</h3>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFile} className="hidden" />
            <button onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center rounded-xl border-2 border-dashed border-[#c7cec2] bg-[#fafbf9] p-5 hover:border-[#0f766e]">
              <UploadCloud className="h-6 w-6 text-[#0f766e] mb-1" />
              <span className="text-xs font-semibold">{busy === 'upload' ? 'Parsing...' : 'Upload PDF, DOCX, TXT or MD'}</span>
              <span className="text-[11px] text-[#5c6a6e]">Saved to backend/uploads/ & extracted cleanly</span>
            </button>
            <textarea rows={9} value={resumeText} onChange={(e) => setResumeText(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] p-3 font-mono text-[11px]" />
            <button onClick={parseText} disabled={busy === 'parse'} className="rounded-lg bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white">
              {busy === 'parse' ? 'Analyzing...' : 'Parse Resume Text'}
            </button>
          </Card>

          <div className="space-y-4">
            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold"><Github className="h-4 w-4" /> GitHub</div>
              <div className="flex gap-2">
                <input value={ghUser} onChange={(e) => setGhUser(e.target.value)} placeholder="username or github.com/username" className="flex-1 rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
                <button onClick={syncGH} disabled={busy === 'gh'} className="rounded-lg bg-[#0f171a] px-3.5 py-2 text-xs font-semibold text-white">{busy === 'gh' ? 'Saving...' : 'Save'}</button>
              </div>
              {user?.githubConnected && (
                <div className="rounded-lg bg-[#fafbf9] border border-[#e1e5dd] p-3 text-xs">
                  <strong>@{user.githubData?.username}</strong> · {user.githubData?.publicRepos} repos · ★ {user.githubData?.totalStars}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold"><Linkedin className="h-4 w-4 text-[#0a66c2]" /> LinkedIn</div>
              <div className="flex gap-2">
                <input value={liUrl} onChange={(e) => setLiUrl(e.target.value)} placeholder="https://www.linkedin.com/in/handle" className="flex-1 rounded-lg border border-[#d4dad0] px-3 py-2 text-xs" />
                <button onClick={syncLI} disabled={busy === 'li'} className="rounded-lg border border-[#0a66c2]/30 bg-[#edf3fe] px-3.5 py-2 text-xs font-semibold text-[#0a66c2]">
                  {busy === 'li' ? 'Saving...' : 'Save'}
                </button>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold"><Globe className="h-4 w-4 text-[#0f766e]" /> Portfolio Link</div>
                <Badge tone="neutral">Optional</Badge>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://yourportfolio.dev"
                  className="flex-1 rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
                <button
                  onClick={savePortfolioLink}
                  disabled={busy === 'portfolio'}
                  className="rounded-lg bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
                >
                  {busy === 'portfolio' ? 'Saving...' : 'Save'}
                </button>
              </div>
              {user?.portfolioUrl && (
                <a
                  href={user.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0f766e] hover:underline break-all"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  {user.portfolioUrl}
                </a>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'skills' && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap gap-2">
            <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Add skill manually (e.g., GraphQL, Terraform)" className="flex-1 min-w-[200px] rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs" />
            <select value={newLevel} onChange={(e) => setNewLevel(e.target.value)} className="rounded-lg border border-[#d4dad0] bg-white px-2.5 py-1.5 text-xs">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button onClick={addSkill} className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add</button>
          </Card>
          <div className="grid gap-4 md:grid-cols-3">
            {['Beginner', 'Intermediate', 'Advanced']
              .filter((level) => (groupedSkills[level] || []).length > 0)
              .map((level) => {
                const items = groupedSkills[level];
                return (
                  <Card key={level} className="p-4">
                    <div className="font-bold text-sm mb-2">{level} <span className="text-xs font-normal text-[#5c6a6e]">({items.length})</span></div>
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((s) => (
                        <Badge key={s.name} tone={level === 'Advanced' ? 'teal' : level === 'Intermediate' ? 'blue' : 'neutral'}>
                          {s.name} · {level}
                        </Badge>
                      ))}
                    </div>
                  </Card>
                );
              })}
          </div>

          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#0f766e]" />
                <div>
                  <h4 className="font-bold text-sm text-[#11181a]">Certifications</h4>
                  <p className="text-[11px] text-[#5c6a6e]">Add certifications along with an optional credential verification link.</p>
                </div>
              </div>
              <Badge tone="neutral">Verification Link Optional</Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Certification Name</label>
                <input
                  value={certName}
                  onChange={(e) => setCertName(e.target.value)}
                  placeholder="e.g., AWS Solutions Architect"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Issuer <span className="font-normal text-[#5c6a6e]">(Optional)</span></label>
                <input
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  placeholder="e.g., Amazon Web Services"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Year <span className="font-normal text-[#5c6a6e]">(Optional)</span></label>
                <input
                  value={certYear}
                  onChange={(e) => setCertYear(e.target.value)}
                  placeholder="e.g., 2026"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Verification Link <span className="font-normal text-[#5c6a6e]">(Optional)</span></label>
                <input
                  type="url"
                  value={certVerifyUrl}
                  onChange={(e) => setCertVerifyUrl(e.target.value)}
                  placeholder="https://credly.com/badges/..."
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-1.5 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={addCustomCert}
              disabled={busy === 'cert'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> {busy === 'cert' ? 'Saving...' : 'Add Certification'}
            </button>

            {(customCerts.length > 0 || (profile?.certifications || []).length > 0) && (
              <div className="grid gap-3 md:grid-cols-2 pt-2 border-t border-[#eef0eb]">
                {customCerts.map((c, idx) => (
                  <div key={`custom-${idx}`} className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3 flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#11181a]">{c.name}</div>
                      {(c.issuer || c.year) && (
                        <div className="text-[11px] text-[#5c6a6e]">
                          {[c.issuer, c.year].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {c.verificationUrl && (
                        <a
                          href={c.verificationUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f766e] hover:underline break-all"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" /> Verify Credential
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustomCert(idx)}
                      className="text-[#5c6a6e] hover:text-[#be123c]"
                      title="Remove certification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {(profile?.certifications || []).map((c, idx) => (
                  <div key={`parsed-${idx}`} className="rounded-xl border border-[#e1e5dd] bg-white p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#11181a]">{c.name}</span>
                      <Badge tone="teal">From Resume</Badge>
                    </div>
                    {(c.issuer || c.year) && (
                      <div className="text-[11px] text-[#5c6a6e]">
                        {[c.issuer, c.year].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {c.verificationUrl && (
                      <a
                        href={c.verificationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f766e] hover:underline break-all"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" /> Verify Credential
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-[#11181a]">Experience Details</h4>
                <p className="text-[11px] text-[#5c6a6e]">Optional — if you have no prior experience, leave as <span className="font-mono font-semibold">NA</span>.</p>
              </div>
              <Badge tone="neutral">Optional</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Company</label>
                <input
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="NA"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Experience</label>
                <input
                  value={expYears}
                  onChange={(e) => setExpYears(e.target.value)}
                  placeholder="NA (e.g. 2 years)"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Job Role</label>
                <input
                  value={expRole}
                  onChange={(e) => setExpRole(e.target.value)}
                  placeholder="NA (e.g. AI Engineer)"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>
            <button
              onClick={saveExperienceDetails}
              disabled={busy === 'exp'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" /> {busy === 'exp' ? 'Saving...' : 'Save Experience Details'}
            </button>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-[#11181a]">Add Project Details</h4>
                <p className="text-[11px] text-[#5c6a6e]">Add your projects along with an optional live demo link.</p>
              </div>
              <Badge tone="neutral">Optional</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Project Name</label>
                <input
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="e.g., OfferShield AI"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Project Demo Link <span className="font-normal text-[#5c6a6e]">(Optional)</span></label>
                <input
                  type="url"
                  value={projDemoUrl}
                  onChange={(e) => setProjDemoUrl(e.target.value)}
                  placeholder="https://demo.example.com"
                  className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Project Details</label>
              <textarea
                rows={3}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Describe what you built, tech stack, and impact..."
                className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
              />
            </div>
            <button
              onClick={addCustomProject}
              disabled={busy === 'proj'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> {busy === 'proj' ? 'Saving...' : 'Add Project'}
            </button>
          </Card>

          {customProjects.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              {customProjects.map((p, i) => (
                <Card key={i} className="p-4 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <strong className="text-xs text-[#11181a]">{p.name}</strong>
                      <button onClick={() => removeCustomProject(i)} className="text-[#5c6a6e] hover:text-[#be123c]" title="Remove project">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {p.description && <p className="text-[11px] text-[#5c6a6e]">{p.description}</p>}
                  </div>
                  {p.demoUrl && (
                    <a href={p.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f766e] hover:underline break-all">
                      <ExternalLink className="h-3 w-3 shrink-0" /> Demo Link
                    </a>
                  )}
                </Card>
              ))}
            </div>
          )}

        </div>
      )}
    </div>
  );
}
