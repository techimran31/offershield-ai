import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Send,
  CheckCircle2,
  RotateCcw,
  UploadCloud,
  FileText,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
  Clock,
  ShieldAlert,
  Monitor,
} from 'lucide-react';
import { Badge, Card, PageHeader, ScoreRing } from '../components/UI';
import InterviewProctorSetup from '../components/InterviewProctorSetup';
import { api } from '../api';

export default function Interviews({ user, initialView = 'start', onRefresh, onToast }) {
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);

  const [sessions, setSessions] = useState([]);
  const [active, setActive] = useState(null);
  const [track, setTrack] = useState('Technical');
  const [jobTitle, setJobTitle] = useState(user?.headline || 'AI Engineer');
  const [companyName, setCompanyName] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [dsaLanguage, setDsaLanguage] = useState('Python');
  const [uploading, setUploading] = useState(false);

  const [answer, setAnswer] = useState('');
  const [code, setCode] = useState('');
  const [crtAnswers, setCrtAnswers] = useState({});
  const [crtCodeAnswers, setCrtCodeAnswers] = useState({});
  const [crtSection, setCrtSection] = useState('A');
  const [lastEval, setLastEval] = useState(null);
  const [busy, setBusy] = useState(false);

  // Video interview & proctoring state
  const [showProctorSetup, setShowProctorSetup] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [recording, setRecording] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [interviewerSpeaking, setInterviewerSpeaking] = useState(false);
  const [warnings, setWarnings] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [screenActive, setScreenActive] = useState(false);
  const screenStreamRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const lastWarnAtRef = useRef(0);

  const isVideoTrack = active && (active.track === 'Technical' || active.track === 'HR') && active.status !== 'completed';
  const isSessionActive = Boolean(active && active.status !== 'completed');

  async function load() {
    const res = await api.getInterviews();
    setSessions(res.interviews || []);
  }
  useEffect(() => { load().catch((e) => onToast(e.message, 'err')); }, []);

  useEffect(() => {
    setActive(null);
    setLastEval(null);
  }, [initialView]);

  useEffect(() => {
    if (user?.headline && !jobTitle) setJobTitle(user.headline);
  }, [user?.headline]);

  const currentQ = active?.questions?.[active.currentIndex];
  useEffect(() => {
    if (currentQ) {
      setCode(currentQ.starterCode || '');
      setAnswer(currentQ.answer || '');
    }
  }, [active?.id, active?.currentIndex]);

  // Start/stop webcam stream for Technical & HR video interviews
  useEffect(() => {
    let cancelled = false;
    async function startCamera() {
      if (!isVideoTrack) {
        stopMedia();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera/Mic not supported in this browser. You can still type your response.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
        setCameraError('');
      } catch {
        setCameraReady(false);
        setCameraError('Camera/Microphone access denied. Enable permissions or type your response below.');
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      stopMedia();
    };
  }, [isVideoTrack, active?.id]);

  function stopMedia() {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    setRecording(false);
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setInterviewerSpeaking(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setScreenActive(false);
    setCameraReady(false);
  }

  function formatTimer(secs) {
    const m = Math.floor(Math.max(0, secs) / 60);
    const s = Math.max(0, secs) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function addWarning(reason) {
    if (!isSessionActive || autoSubmittedRef.current) return;
    const now = Date.now();
    if (now - lastWarnAtRef.current < 2500) return;
    lastWarnAtRef.current = now;
    setWarnings((prev) => {
      if (prev.length >= 3) return prev;
      const next = [...prev, { reason, time: new Date().toLocaleTimeString() }];
      onToast(`Disturbance Warning ${next.length}/3: ${reason}`, 'err');
      return next;
    });
  }

  // Countdown timer for active interview or CRT exam
  useEffect(() => {
    if (!isSessionActive) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [isSessionActive, active?.id]);

  // Proctoring disturbance listeners (tab switch, window blur, offline, extra tabs)
  useEffect(() => {
    if (!isSessionActive) return;
    const onVis = () => {
      if (document.hidden) addWarning('Tab switched or window minimized');
    };
    const onBlur = () => {
      addWarning('Window focus lost');
    };
    const onOffline = () => {
      addWarning('WiFi / Internet connection lost');
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('offline', onOffline);

    let ch = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('offershield_interview_tabs');
      const myId = `active_${Date.now()}`;
      ch.onmessage = (ev) => {
        if (ev.data?.id && ev.data.id !== myId && ev.data.type === 'ping') {
          addWarning('Extra OfferShield tab opened');
          ch.postMessage({ type: 'pong', id: myId });
        }
      };
      ch.postMessage({ type: 'ping', id: myId });
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('offline', onOffline);
      if (ch) ch.close();
    };
  }, [isSessionActive, active?.id]);

  // Auto-submit when timer expires (<3 warnings) or when 3 warnings are reached
  useEffect(() => {
    if (!isSessionActive || autoSubmittedRef.current) return;
    if (warnings.length >= 3) {
      autoSubmittedRef.current = true;
      autoSubmitSession('Auto-submitted: 3 disturbance warnings reached');
    } else if (timeLeft === 0 && active?.startedAt) {
      autoSubmittedRef.current = true;
      autoSubmitSession('Auto-submitted: Time expired');
    }
  }, [warnings.length, timeLeft, isSessionActive]);

  async function autoSubmitSession(reason) {
    if (!active) return;
    if (recording) toggleRecording();
    setBusy(true);
    try {
      if (active.track === 'CRT') {
        const res = await api.submitCrtExam(active.id, {
          answers: crtAnswers,
          codeAnswers: crtCodeAnswers,
          elapsedSeconds: 3600 - timeLeft,
          warningsCount: warnings.length,
          autoSubmitReason: reason,
        });
        setActive(res.interview);
      } else {
        const res = await api.completeInterview(active.id, {
          questionIndex: active.currentIndex,
          answer,
          code: active.track === 'Coding' ? code : '',
          warningsCount: warnings.length,
          autoSubmitReason: reason,
        });
        setActive(res.interview);
      }
      stopMedia();
      await load();
      await onRefresh();
      onToast(reason, warnings.length >= 3 ? 'err' : 'ok');
    } catch (e) {
      onToast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  function toggleRecording() {
    if (recording) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
        recognitionRef.current = null;
      }
      setRecording(false);
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      onToast('Live speech-to-text is unavailable in this browser; type your answer in the transcript box.', 'err');
      return;
    }
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    let finalText = answer ? `${answer.trim()} ` : '';
    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const txt = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += `${txt} `;
        else interim += txt;
      }
      setAnswer(`${finalText}${interim}`.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    rec.start();
    recognitionRef.current = rec;
    setRecording(true);
  }

  function speakQuestion(text) {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.0;
    utter.pitch = 1.0;
    utter.onstart = () => setInterviewerSpeaking(true);
    utter.onend = () => setInterviewerSpeaking(false);
    utter.onerror = () => setInterviewerSpeaking(false);
    window.speechSynthesis.speak(utter);
  }

  // Automatically create interviewer voice when question changes
  useEffect(() => {
    if (isVideoTrack && autoVoice && currentQ?.prompt) {
      speakQuestion(currentQ.prompt);
    }
  }, [isVideoTrack, active?.id, active?.currentIndex, currentQ?.prompt, autoVoice]);

  async function handleResumeUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadResume(file);
      await onRefresh();
      onToast(`Resume "${file.name}" uploaded (ATS ${res.profile.atsScore}/100) for interview tailoring.`);
    } catch (err) {
      onToast(err.message, 'err');
    } finally {
      setUploading(false);
    }
  }

  async function start(overrideTrack, proctorMeta = null) {
    const selectedTrack = overrideTrack || track;
    setBusy(true);
    try {
      const res = await api.startInterview({
        track: selectedTrack,
        difficulty,
        jobTitle,
        companyName,
        dsaLanguage,
      });
      autoSubmittedRef.current = false;
      setWarnings([]);
      setTimeLeft(selectedTrack === 'CRT' ? 3600 : 900);
      if (proctorMeta?.screenStream) {
        screenStreamRef.current = proctorMeta.screenStream;
        setScreenActive(true);
        proctorMeta.screenStream.getVideoTracks()[0]?.addEventListener('ended', () => {
          setScreenActive(false);
          addWarning('Screen share stopped');
        });
      }
      setShowProctorSetup(false);
      setActive(res.interview);
      setCrtAnswers({});
      setCrtSection('A');
      if (selectedTrack === 'CRT') {
        const initCode = {};
        (res.interview?.questions || []).forEach((q) => {
          if (q.type === 'code') initCode[q.id] = q.starterCode || '';
        });
        setCrtCodeAnswers(initCode);
      } else {
        setCrtCodeAnswers({});
      }
      setLastEval(null);
      await load();
      onToast(
        selectedTrack === 'CRT'
          ? `Started 3-Section CRT Mock Exam (DSA: ${dsaLanguage}).`
          : `Started ${selectedTrack} Video Interview for ${jobTitle || 'Target Role'}.`
      );
    } catch (e) {
      onToast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer() {
    if (recording) toggleRecording();
    if (!answer.trim() && !code.trim()) return onToast('Record or enter your answer first.', 'err');
    setBusy(true);
    try {
      const res = await api.answerInterview(active.id, {
        questionIndex: active.currentIndex,
        answer,
        code: active.track === 'Coding' ? code : '',
      });
      setLastEval(res.evaluation);
      setActive(res.interview);
      await load();
      await onRefresh();
      onToast(`Scored ${res.evaluation.score}/100!`);
    } catch (e) {
      onToast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  async function submitCrt() {
    setBusy(true);
    try {
      const res = await api.submitCrtExam(active.id, {
        answers: crtAnswers,
        codeAnswers: crtCodeAnswers,
      });
      setActive(res.interview);
      await load();
      await onRefresh();
      onToast(`CRT Mock Exam graded: ${res.result?.earnedMarks ?? res.interview.overallScore}/100 marks!`);
    } catch (e) {
      onToast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  const crtQuestions = active?.track === 'CRT' ? active.questions || [] : [];
  const secA = crtQuestions.filter((q) => (q.section || '').startsWith('Section A'));
  const secB = crtQuestions.filter((q) => (q.section || '').startsWith('Section B'));
  const secC = crtQuestions.filter((q) => (q.section || '').startsWith('Section C'));
  const activeCrtList = crtSection === 'A' ? secA : crtSection === 'B' ? secB : secC;

  return (
    <div className="space-y-5">
      <PageHeader
        code="Module 5 · Interview Agent"
        title="AI Mock Interview Academy"
        description="Take Technical & HR Video Interviews with score & improvement feedback, or a 3-section CRT Mock Exam (Arithmetic 30M, Verbal 20M, DSA 50M)."
        actions={active && (
          <button onClick={() => { stopMedia(); setActive(null); setLastEval(null); }} className="inline-flex items-center gap-1 rounded-lg border border-[#d4dad0] bg-white px-3 py-1.5 text-xs font-semibold">
            <RotateCcw className="h-3.5 w-3.5" /> Lobby
          </button>
        )}
      />

      {!active ? (
        <div className="space-y-5">
          {initialView !== 'history' && (
            <Card className="p-6 space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ['Technical', 'Technical Video Interview', 'Live camera & voice Q&A with score & improvement feedback'],
                  ['HR', 'HR Video Interview', 'Behavioral STAR video interview with score & coaching'],
                  ['CRT', 'CRT Mock Exam', '3 Sections: Arithmetic (30M), Verbal (20M) & DSA 5 Programs (50M)'],
                ].map(([id, title, desc]) => (
                  <button
                    key={id}
                    onClick={() => setTrack(id)}
                    className={`rounded-xl border p-4 text-left transition ${track === id ? 'border-[#0f766e] bg-[#e6f4f2] ring-1 ring-[#0f766e]/30' : 'border-[#e1e5dd] bg-[#fafbf9] hover:bg-white'}`}
                  >
                    <div className="text-sm font-bold text-[#11181a]">{title}</div>
                    <div className="text-[11px] text-[#5c6a6e] mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-5 items-end border-t border-[#eef0eb] pt-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Job Title</label>
                  <input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g., AI Engineer"
                    className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Company Name</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g., Google, Stripe"
                    className="w-full rounded-lg border border-[#d4dad0] px-3 py-2 text-xs focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Interview Level</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] bg-white px-3 py-2 text-xs">
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
                {track === 'CRT' ? (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#2c383b]">DSA Language</label>
                    <select value={dsaLanguage} onChange={(e) => setDsaLanguage(e.target.value)} className="w-full rounded-lg border border-[#d4dad0] bg-white px-3 py-2 text-xs">
                      <option value="C">C</option>
                      <option value="C++">C++</option>
                      <option value="Java">Java</option>
                      <option value="Python">Python</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#2c383b]">Resume (Optional)</label>
                    <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md" onChange={handleResumeUpload} className="hidden" />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d4dad0] bg-white px-3 py-2 text-xs font-semibold hover:border-[#0f766e]"
                    >
                      <UploadCloud className="h-3.5 w-3.5 text-[#0f766e]" />
                      {uploading ? 'Uploading...' : user?.resumeFilename ? 'Update Resume' : 'Upload Resume'}
                    </button>
                  </div>
                )}
                <button
                  disabled={busy}
                  onClick={() => setShowProctorSetup(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" /> {track === 'CRT' ? 'Start CRT Mock Exam' : 'Start Video Interview'}
                </button>
              </div>

              {user?.resumeFilename && (
                <div className="flex items-center gap-2 text-[11px] text-[#0f5f59]">
                  <FileText className="h-3.5 w-3.5" /> Using resume: <strong>{user.resumeFilename}</strong>
                </div>
              )}
            </Card>
          )}

          {showProctorSetup && initialView !== 'history' && (
            <InterviewProctorSetup
              track={track}
              jobTitle={jobTitle}
              companyName={companyName}
              difficulty={difficulty}
              onCancel={() => setShowProctorSetup(false)}
              onProceed={(meta) => start(track, meta)}
            />
          )}

          {initialView === 'history' && (
            <Card className="p-5">
              <h3 className="text-sm font-bold mb-3">My Interviews ({sessions.length})</h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#eef0eb] font-mono text-[10px] text-[#5c6a6e] uppercase">
                    <th className="py-2">Track</th><th>Level</th><th>Status</th><th>Score</th><th>Feedback</th><th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2ed]">
                  {sessions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-semibold">{s.focusTopic || s.track}</td>
                      <td>{s.difficulty}</td>
                      <td><Badge tone={s.status === 'completed' ? 'teal' : 'amber'}>{s.status}</Badge></td>
                      <td className="font-mono font-bold">{s.overallScore ?? '—'}</td>
                      <td className="text-[#5c6a6e] max-w-md truncate">{s.feedbackSummary || 'In progress'}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setActive(s)}
                          className="rounded-lg border border-[#d4dad0] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#0f766e]"
                        >
                          {s.status === 'completed' ? 'Review' : 'Resume'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      ) : active.status === 'completed' ? (
        <Card className="p-8 space-y-6">
          <div className="text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#0f766e]" />
            <h2 className="text-2xl font-bold">{active.track === 'CRT' ? 'CRT Mock Exam Complete!' : `${active.track} Video Interview Complete!`}</h2>
            <p className="text-sm text-[#5c6a6e]">{active.feedbackSummary}</p>
            <div className="flex flex-wrap justify-center gap-6 pt-2">
              <ScoreRing score={active.overallScore || 0} size={96} stroke={9} label="Overall" />
              {Object.entries(active.dimensionScores || {}).map(([k, v]) => (
                <ScoreRing key={k} score={v} size={74} stroke={7} label={k} />
              ))}
            </div>
          </div>

          {active.track === 'CRT' ? (
            <div className="space-y-3 border-t border-[#eef0eb] pt-5">
              <h3 className="text-sm font-bold">Section & Answer Review</h3>
              {(active.questions || []).map((q, idx) => (
                <div key={q.id || idx} className={`rounded-xl border p-4 text-xs ${q.isCorrect ? 'border-[#b7e0da] bg-[#e6f4f2]/40' : 'border-[#f4c0cb] bg-[#fdecef]/40'}`}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge tone="neutral">{q.section}</Badge>
                    <Badge tone={q.isCorrect ? 'teal' : 'crimson'}>
                      {q.earnedMarks ?? (q.isCorrect ? q.marks || 1 : 0)} / {q.marks || 1} Marks
                    </Badge>
                  </div>
                  <div className="font-semibold text-[#11181a] mb-1">Q{idx + 1}. {q.prompt}</div>
                  {q.type === 'code' ? (
                    <>
                      <pre className="mt-1 rounded-lg bg-[#0f171a] p-2.5 font-mono text-[11px] text-[#d6ebe4] overflow-x-auto">{q.submittedCode || '// No code submitted'}</pre>
                      {q.modelAnswer && <div className="mt-1.5 text-[11px] text-[#3d4a4e]"><strong>Expected Approach:</strong> {q.modelAnswer}</div>}
                    </>
                  ) : (
                    <>
                      <div className="text-[#5c6a6e]">Correct Answer: <strong>{q.options?.[q.correctIndex]}</strong></div>
                      {q.explanation && <div className="mt-1 text-[11px] text-[#3d4a4e]">{q.explanation}</div>}
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 border-t border-[#eef0eb] pt-5">
              <h3 className="text-sm font-bold text-[#11181a]">Detailed Score & What You Should Improve</h3>
              {(active.questions || []).map((q, idx) => {
                const ev = q.evaluation || {};
                return (
                  <div key={q.id || idx} className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#11181a]">Q{idx + 1}. {q.prompt}</span>
                      <Badge tone={(ev.score ?? 0) >= 80 ? 'teal' : (ev.score ?? 0) >= 60 ? 'amber' : 'crimson'}>
                        {ev.score ?? 0}/100
                      </Badge>
                    </div>
                    {ev.feedback && <p className="text-[#3d4a4e]">{ev.feedback}</p>}
                    {(ev.strengths || []).length > 0 && (
                      <div className="text-[#0f5f59]"><strong>Strengths:</strong> {ev.strengths.join(' ')}</div>
                    )}
                    {(ev.improvements || []).length > 0 && (
                      <div className="text-[#b45309]"><strong>What Should Improve:</strong> {ev.improvements.join(' ')}</div>
                    )}
                    {ev.modelAnswer && (
                      <div className="rounded-lg border border-[#e1e5dd] bg-white p-2.5 text-[11px] text-[#4b585c]">
                        <strong>Model Answer:</strong> {ev.modelAnswer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="text-center">
            <button onClick={() => setActive(null)} className="rounded-lg bg-[#0f766e] px-5 py-2 text-xs font-semibold text-white">Back to Lobby</button>
          </div>
        </Card>
      ) : active.track === 'CRT' ? (
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="teal">CRT Mock Exam (100 Marks)</Badge>
                <Badge>{active.difficulty}</Badge>
                {(companyName || crtQuestions[0]?.companyPattern) && (
                  <Badge tone="blue">{crtQuestions[0]?.companyPattern || `${companyName} Pattern`}</Badge>
                )}
                <span className="text-xs text-[#5c6a6e]">DSA Language: <strong>{dsaLanguage}</strong></span>
                <Badge tone={warnings.length >= 2 ? 'crimson' : warnings.length === 1 ? 'amber' : 'teal'}>
                  <ShieldAlert className="h-3 w-3 mr-1 inline" />
                  Warnings: {warnings.length}/3
                </Badge>
                {screenActive && (
                  <Badge tone="teal">
                    <Monitor className="h-3 w-3 mr-1 inline" /> Screen Shared
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${timeLeft <= 120 ? 'text-[#be123c]' : 'text-[#11181a]'}`}>
                  <Clock className="h-3.5 w-3.5" /> {formatTimer(timeLeft)}
                </span>
                <span className="font-mono text-xs font-semibold text-[#0f766e]">
                  Attempted {Object.keys(crtAnswers).length + Object.values(crtCodeAnswers).filter((c) => c && c.trim().length > 0).length}/{crtQuestions.length}
                </span>
              </div>
            </div>

            {warnings.length > 0 && (
              <div className="rounded-lg border border-[#f4c0cb] bg-[#fdecef] px-3 py-2 text-[11px] text-[#881337]">
                <strong>Proctoring Alerts ({warnings.length}/3):</strong>{' '}
                {warnings.map((w, i) => `${i + 1}. ${w.reason} (${w.time})`).join(' · ')} — Exam auto-submits at 3 warnings or timeout.
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-[#eef0eb] pt-3">
              {[
                ['A', `Section A: Arithmetic (${secA.length} Qs · 30 Marks)`],
                ['B', `Section B: Verbal (${secB.length} Qs · 20 Marks)`],
                ['C', `Section C: DSA (${secC.length} Programs · 50 Marks)`],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCrtSection(id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${crtSection === id ? 'bg-[#0f171a] text-white' : 'border border-[#d4dad0] bg-white text-[#5c6a6e] hover:bg-[#fafbf9]'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </Card>

          {activeCrtList.map((q, idx) => (
            <Card key={q.id || idx} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Badge tone="blue">{q.section}</Badge>
                <span className="font-mono text-[11px] text-[#5c6a6e]">
                  Q{idx + 1} · {q.marks || 1} Mark{(q.marks || 1) > 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#11181a]">{q.prompt}</p>
              {q.type === 'code' ? (
                <textarea
                  rows={8}
                  value={crtCodeAnswers[q.id] ?? q.starterCode ?? ''}
                  onChange={(e) => setCrtCodeAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  className="w-full rounded-xl bg-[#0f171a] p-4 font-mono text-xs text-[#d6ebe4]"
                  placeholder={`Write your ${dsaLanguage} solution here...`}
                />
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {(q.options || []).map((opt, oi) => {
                    const chosen = crtAnswers[q.id] === oi;
                    return (
                      <button
                        type="button"
                        key={oi}
                        onClick={() => setCrtAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition ${chosen ? 'border-[#0f766e] bg-[#e6f4f2] font-semibold text-[#0f5f59]' : 'border-[#d4dad0] bg-white hover:bg-[#fafbf9]'}`}
                      >
                        {String.fromCharCode(65 + oi)}. {opt}
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>
          ))}

          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              {crtSection !== 'A' && (
                <button type="button" onClick={() => setCrtSection(crtSection === 'C' ? 'B' : 'A')} className="rounded-lg border border-[#d4dad0] bg-white px-4 py-2 text-xs font-semibold">
                  Previous Section
                </button>
              )}
              {crtSection !== 'C' && (
                <button type="button" onClick={() => setCrtSection(crtSection === 'A' ? 'B' : 'C')} className="rounded-lg border border-[#0f766e] bg-[#e6f4f2] px-4 py-2 text-xs font-semibold text-[#0f5f59]">
                  Next Section
                </button>
              )}
            </div>
            <button disabled={busy} onClick={submitCrt} className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0d645d]">
              <Send className="h-3.5 w-3.5" /> {busy ? 'Grading Exam...' : 'Submit CRT Mock Exam'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="p-6 space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="teal">{active.track} Video Interview</Badge>
                <Badge>{active.difficulty}</Badge>
                {companyName && <Badge tone="neutral">{companyName}</Badge>}
                {jobTitle && <Badge tone="blue">{jobTitle}</Badge>}
                <span className="font-mono text-xs text-[#5c6a6e]">Q {active.currentIndex + 1}/{active.questions.length}</span>
                <Badge tone={warnings.length >= 2 ? 'crimson' : warnings.length === 1 ? 'amber' : 'teal'}>
                  <ShieldAlert className="h-3 w-3 mr-1 inline" />
                  Warnings: {warnings.length}/3
                </Badge>
                <span className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${timeLeft <= 120 ? 'text-[#be123c]' : 'text-[#11181a]'}`}>
                  <Clock className="h-3.5 w-3.5" /> {formatTimer(timeLeft)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5c6a6e] cursor-pointer">
                  <input type="checkbox" checked={autoVoice} onChange={(e) => setAutoVoice(e.target.checked)} className="accent-[#0f766e]" />
                  Auto-Voice
                </label>
                <button
                  type="button"
                  onClick={() => speakQuestion(currentQ?.prompt)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4dad0] bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#fafbf9]"
                >
                  <Volume2 className={`h-3.5 w-3.5 ${interviewerSpeaking ? 'text-[#be123c] animate-pulse' : 'text-[#0f766e]'}`} />
                  {interviewerSpeaking ? 'Speaking...' : 'Replay Voice'}
                </button>
              </div>
            </div>

            {warnings.length > 0 && (
              <div className="rounded-lg border border-[#f4c0cb] bg-[#fdecef] px-3 py-2 text-[11px] text-[#881337]">
                <strong>Disturbance Warnings ({warnings.length}/3):</strong>{' '}
                {warnings.map((w, i) => `${i + 1}. ${w.reason} (${w.time})`).join(' · ')} — Session auto-submits at 3 warnings or timeout.
              </div>
            )}

            <div className="relative overflow-hidden rounded-xl bg-[#0f171a] aspect-video flex items-center justify-center">
              <video ref={videoRef} autoPlay muted playsInline className={`h-full w-full object-cover -scale-x-100 ${cameraReady ? 'block' : 'hidden'}`} />
              {cameraReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-44 w-36 rounded-full border border-dashed border-[#2dd4bf]/60" />
                </div>
              )}
              {!cameraReady && (
                <div className="flex flex-col items-center gap-2 p-6 text-center text-xs text-[#9fb3b8]">
                  <VideoOff className="h-7 w-7 text-[#5c6a6e]" />
                  <span>{cameraError || 'Starting camera...'}</span>
                </div>
              )}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${cameraReady ? 'bg-[#0f766e] text-white' : 'bg-[#2c383b] text-[#d4dad0]'}`}>
                  <Video className="h-3 w-3" /> {cameraReady ? 'Camera Live · Proper Angle' : 'Camera Off'}
                </span>
                {recording && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#be123c] px-2.5 py-1 text-[10px] font-semibold text-white animate-pulse">
                    REC
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#0f766e]">
                <span>Interviewer Question Transcript</span>
                {interviewerSpeaking && <span className="animate-pulse">AI Interviewer Speaking...</span>}
              </div>
              <p className="text-base font-semibold text-[#11181a]">{currentQ?.prompt}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleRecording}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${recording ? 'bg-[#be123c] text-white' : 'border border-[#0f766e] bg-[#e6f4f2] text-[#0f5f59]'}`}
              >
                {recording ? <><MicOff className="h-3.5 w-3.5" /> Stop Recording</> : <><Mic className="h-3.5 w-3.5" /> Start Voice Answer</>}
              </button>
            </div>

            <textarea
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Your spoken answer transcript appears here (you can also type or edit)..."
              className="w-full rounded-xl border border-[#d4dad0] p-3 text-sm"
            />
            <button disabled={busy} onClick={submitAnswer} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-5 py-2 text-xs font-semibold text-white">
              <Send className="h-3.5 w-3.5" /> {busy ? 'Grading...' : 'Submit & Grade Answer'}
            </button>
          </Card>

          <Card className="p-5 lg:col-span-4 space-y-3">
            <h3 className="text-sm font-bold">Instant Rubric Feedback</h3>
            {lastEval ? (
              <>
                <ScoreRing score={lastEval.score} size={74} stroke={7} label="Last Q" />
                <p className="text-xs text-[#3d4a4e]">{lastEval.feedback}</p>
                <div className="text-[11px]"><strong>Strengths:</strong> {(lastEval.strengths || []).join(' ')}</div>
                <div className="text-[11px] text-[#b45309]"><strong>What Should Improve:</strong> {(lastEval.improvements || []).join(' ')}</div>
              </>
            ) : <p className="text-xs text-[#5c6a6e]">Record or type your response to see instant scoring and improvement feedback.</p>}
          </Card>
        </div>
      )}
    </div>
  );
}
