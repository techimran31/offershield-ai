const TOKEN_KEY = 'offershield_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function apiUrl(path) {
  if (!API_BASE) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function req(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const res = await fetch(apiUrl(path), {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.detail || data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => req('/api/health'),

  // Auth
  register: (payload) => req('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => req('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => req('/api/auth/me'),

  // Profile & Analytics
  getProfile: () => req('/api/profile'),
  updateProfile: (payload) => req('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  connectGitHub: (username) => req('/api/profile/github', { method: 'POST', body: JSON.stringify({ username }) }),
  connectLinkedIn: (payload) => req('/api/profile/linkedin', { method: 'POST', body: JSON.stringify(payload) }),
  savePortfolio: (url) => req('/api/profile/portfolio', { method: 'POST', body: JSON.stringify({ url }) }),
  analyzeLinkedIn: (targetRole, linkedinUrl, file) => {
    const fd = new FormData();
    fd.append('targetRole', targetRole || '');
    fd.append('linkedinUrl', linkedinUrl || '');
    if (file) fd.append('file', file);
    return req('/api/profile/linkedin-analyze', { method: 'POST', body: fd });
  },
  getAgents: () => req('/api/profile/agents'),
  getAnalytics: () => req('/api/profile/analytics'),
  createGoal: (payload) => req('/api/profile/goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateGoal: (id, payload) => req(`/api/profile/goals/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGoal: (id) => req(`/api/profile/goals/${id}`, { method: 'DELETE' }),

  // Resume & Intelligence
  uploadResume: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return req('/api/resume/upload', { method: 'POST', body: fd });
  },
  saveResumeText: (resumeText, filename) =>
    req('/api/resume/text', { method: 'POST', body: JSON.stringify({ resumeText, filename }) }),
  reanalyzeResume: () => req('/api/resume/analyze', { method: 'POST' }),
  checkResumeBuilderAts: (payload) => req('/api/resume/ats-check', { method: 'POST', body: JSON.stringify(payload) }),
  checkUploadedResumeAts: async (file, targetRole = '') => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('targetRole', targetRole);
    try {
      return await req('/api/resume/ats-check-upload', { method: 'POST', body: fd });
    } catch (err) {
      if (err.status !== 404) throw err;
      // Fallback for older backend deployments without /api/resume/ats-check-upload.
      const uploaded = await api.uploadResume(file);
      const res = await api.checkResumeBuilderAts({
        targetRole,
        fullName: uploaded?.user?.fullName || '',
        skills: (uploaded?.profile?.skills || []).map((s) => s.name).join(', '),
        projects: uploaded?.user?.resumeText || '',
      });
      return {
        ...res,
        filename: uploaded?.user?.resumeFilename || file.name,
      };
    }
  },
  downloadFormattedResume: async (payload) => {
    const token = getToken();
    const res = await fetch(apiUrl('/api/resume/download'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      if (res.status === 404) {
        const lines = [
          payload.fullName || 'Candidate Name',
          payload.targetRole || 'Target Role',
          [payload.email, payload.phone, payload.location].filter(Boolean).join(' · '),
          '',
          'SKILLS',
          payload.skills || '—',
          '',
          payload.experience ? `EXPERIENCE\n${payload.experience}\n` : '',
          'PROJECTS',
          payload.projects || '—',
          '',
          'EDUCATION',
          payload.education || '—',
          '',
          payload.certifications ? `CERTIFICATIONS\n${payload.certifications}\n` : '',
          payload.achievements ? `ACHIEVEMENTS\n${payload.achievements}\n` : '',
        ].filter((l) => l !== '').join('\n');
        const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
        blob._fallbackExt = 'txt';
        return blob;
      }
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || data.error || `Download failed (${res.status})`);
    }
    return res.blob();
  },
  addSkill: (name, category, proficiency = 'Intermediate') =>
    req('/api/resume/skills', { method: 'POST', body: JSON.stringify({ name, category, proficiency }) }),
  toggleSkillLearned: (skill, learned) =>
    req('/api/resume/skill-learned', { method: 'POST', body: JSON.stringify({ skill, learned }) }),

  // Jobs & Scam Verification
  getJobs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return req(`/api/jobs${qs ? `?${qs}` : ''}`);
  },
  discoverJobs: () => req('/api/jobs/discover', { method: 'POST' }),
  searchJobSources: (payload) => req('/api/jobs/search-sources', { method: 'POST', body: JSON.stringify(payload) }),
  importJob: (payload) => req('/api/jobs', { method: 'POST', body: JSON.stringify(payload) }),
  toggleSaveJob: (jobId) => req(`/api/jobs/${jobId}/save`, { method: 'POST' }),
  getScamReports: () => req('/api/jobs/scam-reports'),
  verifyScam: (payload) => req('/api/jobs/verify', { method: 'POST', body: JSON.stringify(payload) }),

  // Applications
  getApplications: () => req('/api/applications'),
  prepareApplication: (jobId, tone = 'Confident') =>
    req('/api/applications/prepare', { method: 'POST', body: JSON.stringify({ jobId, tone }) }),
  updateApplication: (id, payload) => req(`/api/applications/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  approveApplication: (id, notes = '') =>
    req(`/api/applications/${id}/approve`, { method: 'POST', body: JSON.stringify({ notes }) }),
  deleteApplication: (id) => req(`/api/applications/${id}`, { method: 'DELETE' }),

  // Interviews
  getInterviews: () => req('/api/interviews'),
  startInterview: (payload) => req('/api/interviews/start', { method: 'POST', body: JSON.stringify(payload) }),
  answerInterview: (id, payload) =>
    req(`/api/interviews/${id}/answer`, { method: 'POST', body: JSON.stringify(payload) }),
  completeInterview: (id, payload) =>
    req(`/api/interviews/${id}/complete`, { method: 'POST', body: JSON.stringify(payload) }),
  submitCrtExam: (id, payload) =>
    req(`/api/interviews/${id}/submit-crt`, { method: 'POST', body: JSON.stringify(payload) }),
};
