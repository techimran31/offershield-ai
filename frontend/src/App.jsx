import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { Layout } from './components/Layout';
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Jobs from './pages/Jobs';
import Interviews from './pages/Interviews';
import CareerAnalytics from './pages/CareerAnalytics';
import ResumeBuilder from './pages/ResumeBuilder';
import LinkedInAnalyzer from './pages/LinkedInAnalyzer';
import { api, getToken, setToken } from './api';

export default function App() {
  const [authView, setAuthView] = useState('welcome');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [page, setPage] = useState('profile');
  const [booting, setBooting] = useState(true);
  const [pendingAppJobId, setPendingAppJobId] = useState(null);
  const [searchedJobs, setSearchedJobs] = useState([]);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, tone = 'ok') => {
    setToast({ msg, tone });
    setTimeout(() => setToast((c) => (c?.msg === msg ? null : c)), 3500);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [h, a] = await Promise.all([api.health(), api.getAnalytics()]);
      setAiStatus(h.ai);
      setUser(a.user);
      setProfile(a.profile);
      setAnalytics(a.analytics);
      setLogs(a.logs || []);
    } catch {
      setToken('');
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      if (getToken()) await refreshAll();
      setBooting(false);
    })();
  }, [refreshAll]);

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6f3] text-sm text-[#5c6a6e]">
        Loading OfferShield AI...
      </div>
    );
  }

  if (!user) {
    if (authView === 'register') {
      return (
        <Register
          onSuccess={async () => { await refreshAll(); setPage('profile'); }}
          onGoLogin={() => setAuthView('login')}
        />
      );
    }
    if (authView === 'login') {
      return (
        <Login
          onSuccess={async () => { await refreshAll(); setPage('profile'); }}
          onGoRegister={() => setAuthView('register')}
        />
      );
    }
    return (
      <Welcome
        onSignIn={() => setAuthView('login')}
        onRegister={() => setAuthView('register')}
      />
    );
  }

  return (
    <>
      <Layout
        active={page}
        onNavigate={setPage}
        user={user}
        readiness={analytics?.careerReadiness ?? 0}
        aiStatus={aiStatus}
        onLogout={() => { setToken(''); setUser(null); setAuthView('welcome'); }}
      >
        {page === 'profile' && <Profile user={user} profile={profile} onRefresh={refreshAll} onToast={showToast} />}
        {page === 'resume-builder' && <ResumeBuilder user={user} profile={profile} onToast={showToast} />}
        {page === 'linkedin-analyzer' && <LinkedInAnalyzer user={user} onToast={showToast} />}
        {page === 'jobs' && (
          <Jobs
            searchedJobs={searchedJobs}
            onSearchedJobs={setSearchedJobs}
            pendingJobId={pendingAppJobId}
            onClearPending={() => setPendingAppJobId(null)}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}
        {page === 'interviews' && <Interviews user={user} initialView="start" onRefresh={refreshAll} onToast={showToast} />}
        {page === 'my-interviews' && <Interviews user={user} initialView="history" onRefresh={refreshAll} onToast={showToast} />}
        {page === 'analytics' && <CareerAnalytics analytics={analytics} onRefresh={refreshAll} onToast={showToast} />}
      </Layout>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${toast.tone === 'err' ? 'bg-[#fdecef] border-[#f4c0cb] text-[#881337]' : 'bg-[#0f171a] border-[#1f3235] text-white'}`}>
            {toast.tone === 'err' ? <AlertTriangle className="h-4 w-4 text-[#be123c]" /> : <CheckCircle2 className="h-4 w-4 text-[#2dd4bf]" />}
            {toast.msg}
          </div>
        </div>
      )}
    </>
  );
}
