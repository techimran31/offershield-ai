import React, { useEffect, useRef, useState } from 'react';
import { Play, Send, CheckCircle2, RotateCcw, UploadCloud, FileText } from 'lucide-react';
import { Badge, Card, PageHeader, ScoreRing } from '../components/UI';
import { api } from '../api';

export default function Interviews({ user, onRefresh, onToast }) {
  const fileRef = useRef(null);
  const [sessions, setSessions] = useState([]);
  const [active, setActive] = useState(null);
  const [track, setTrack] = useState('Technical');
  const [jobTitle, setJobTitle] = useState(user?.headline || 'AI Engineer');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [dsaLanguage, setDsaLanguage] = useState('Python');
  const [uploading, setUploading] = useState(false);

  const [answer, setAnswer] = useState('');
  const [code, setCode] = useState('');
  const [crtAnswers, setCrtAnswers] = useState({});
  const [lastEval, setLastEval] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await api.getInterviews();
    setSessions(res.interviews || []);
  }
  useEffect(() => { load().catch((e) => onToast(e.message, 'err')); }, []);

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

  async function start(overrideTrack) {
    const selectedTrack = overrideTrack || track;
    setBusy(true);
    try {
      const res = await api.startInterview({
        track: selectedTrack,
        difficulty,
        jobTitle,
        dsaLanguage,
      });
      setActive(res.interview);
      setCrtAnswers({});
      setLastEval(null);
      await load();
      onToast(selectedTrack === 'CRT' ? `Started CRT Mock Exam (DSA: ${dsaLanguage}).` : `Started ${selectedTrack} Interview for ${jobTitle || 'Target Role'}.`);
    } catch (e) {
      onToast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer() {
    if (!answer.trim() && !code.trim()) return onToast('Enter an answer or code first.', 'err');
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
      const res = await api.submitCrtExam(active.id, { answers: crtAnswers });
      setActive(res.interview);
      await load();
      await onRefresh();
      onToast(`CRT Mock Exam graded: ${res.interview.overallScore}/100!`);
    } catch (e) {
      onToast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        code="Module 5 · Interview Agent"
        title="AI Mock Interview Academy"
        description="Practice Technical & HR interviews or take a full CRT Mock Exam (Aptitude, Logical Reasoning, Verbal Ability, and DSA)."
        actions={active && (
          <button onClick={() => { setActive(null); setLastEval(null); }} className="inline-flex items-center gap-1 rounded-lg border border-[#d4dad0] bg-white px-3 py-1.5 text-xs font-semibold">
            <RotateCcw className="h-3.5 w-3.5" /> Lobby
          </button>
        )}
      />

      {!active ? (
        <div className="space-y-5">
          <Card className="p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Technical', 'Technical Interview', 'System design, architecture & role-specific depth'],
                ['HR', 'HR Interview', 'Behavioral STAR method & leadership scenarios'],
                ['CRT', 'CRT Mock Exam', 'Aptitude, Logical Reasoning, Verbal & DSA MCQs'],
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

            <div className="grid gap-3 sm:grid-cols-4 items-end border-t border-[#eef0eb] pt-4">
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
                onClick={() => start()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" /> {track === 'CRT' ? 'Start CRT Mock Exam' : 'Start Interview'}
              </button>
            </div>

            {user?.resumeFilename && (
              <div className="flex items-center gap-2 text-[11px] text-[#0f5f59]">
                <FileText className="h-3.5 w-3.5" /> Using resume: <strong>{user.resumeFilename}</strong>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Session History ({sessions.length})</h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#eef0eb] font-mono text-[10px] text-[#5c6a6e] uppercase">
                  <th className="py-2">Track</th><th>Level</th><th>Status</th><th>Score</th><th>Feedback</th>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : active.status === 'completed' ? (
        <Card className="p-8 space-y-6">
          <div className="text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#0f766e]" />
            <h2 className="text-2xl font-bold">{active.track === 'CRT' ? 'CRT Mock Exam Complete!' : `${active.track} Interview Complete!`}</h2>
            <p className="text-sm text-[#5c6a6e]">{active.feedbackSummary}</p>
            <div className="flex flex-wrap justify-center gap-6 pt-2">
              <ScoreRing score={active.overallScore || 0} size={96} stroke={9} label="Overall" />
              {Object.entries(active.dimensionScores || {}).map(([k, v]) => (
                <ScoreRing key={k} score={v} size={74} stroke={7} label={k} />
              ))}
            </div>
          </div>

          {active.track === 'CRT' && (
            <div className="space-y-3 border-t border-[#eef0eb] pt-5">
              <h3 className="text-sm font-bold">Answer Review</h3>
              {(active.questions || []).map((q, idx) => (
                <div key={q.id || idx} className={`rounded-xl border p-4 text-xs ${q.isCorrect ? 'border-[#b7e0da] bg-[#e6f4f2]/40' : 'border-[#f4c0cb] bg-[#fdecef]/40'}`}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge tone="neutral">{q.section}</Badge>
                    <Badge tone={q.isCorrect ? 'teal' : 'crimson'}>{q.isCorrect ? 'Correct' : 'Incorrect'}</Badge>
                  </div>
                  <div className="font-semibold text-[#11181a] mb-1">Q{idx + 1}. {q.prompt}</div>
                  <div className="text-[#5c6a6e]">Correct Answer: <strong>{q.options?.[q.correctIndex]}</strong></div>
                  {q.explanation && <div className="mt-1 text-[11px] text-[#3d4a4e]">{q.explanation}</div>}
                </div>
              ))}
            </div>
          )}

          <div className="text-center">
            <button onClick={() => setActive(null)} className="rounded-lg bg-[#0f766e] px-5 py-2 text-xs font-semibold text-white">Back to Lobby</button>
          </div>
        </Card>
      ) : active.track === 'CRT' ? (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">CRT Mock Exam</Badge>
              <Badge>{active.difficulty}</Badge>
              <span className="text-xs text-[#5c6a6e]">Aptitude · Logical Reasoning · Verbal Ability · DSA ({dsaLanguage})</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0f766e]">
              Answered {Object.keys(crtAnswers).length}/{active.questions?.length || 0}
            </span>
          </Card>

          {(active.questions || []).map((q, idx) => (
            <Card key={q.id || idx} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Badge tone="blue">{q.section}</Badge>
                <span className="font-mono text-[11px] text-[#5c6a6e]">Q{idx + 1}</span>
              </div>
              <p className="text-sm font-semibold text-[#11181a]">{q.prompt}</p>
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
            </Card>
          ))}

          <div className="flex justify-end">
            <button disabled={busy} onClick={submitCrt} className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0d645d]">
              <Send className="h-3.5 w-3.5" /> {busy ? 'Grading Exam...' : 'Submit CRT Mock Exam'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="p-6 space-y-4 lg:col-span-8">
            <div className="flex items-center gap-2">
              <Badge tone="teal">{active.track}</Badge>
              <Badge>{active.difficulty}</Badge>
              {jobTitle && <Badge tone="blue">{jobTitle}</Badge>}
              <span className="font-mono text-xs text-[#5c6a6e]">Q {active.currentIndex + 1}/{active.questions.length}</span>
            </div>
            <p className="text-base font-semibold text-[#11181a]">{currentQ?.prompt}</p>
            {active.track === 'Coding' && (
              <textarea rows={9} value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-xl bg-[#0f171a] p-4 font-mono text-xs text-[#d6ebe4]" />
            )}
            <textarea rows={active.track === 'Coding' ? 4 : 7} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your response..." className="w-full rounded-xl border border-[#d4dad0] p-3 text-sm" />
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
                <div className="text-[11px]"><strong>Improve:</strong> {(lastEval.improvements || []).join(' ')}</div>
              </>
            ) : <p className="text-xs text-[#5c6a6e]">Submit your response to see instant scoring and coaching.</p>}
          </Card>
        </div>
      )}
    </div>
  );
}
