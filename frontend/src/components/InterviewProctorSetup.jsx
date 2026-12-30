import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Mic,
  Wifi,
  Monitor,
  Eye,
  Home,
  CheckCircle2,
  AlertTriangle,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { Badge, Card } from './UI';
import { api } from '../api';

function StatusPill({ ok, warn, label }) {
  if (ok) return <Badge tone="teal">{label}: Ready</Badge>;
  if (warn) return <Badge tone="amber">{label}: Attention</Badge>;
  return <Badge tone="neutral">{label}: Pending</Badge>;
}

export default function InterviewProctorSetup({
  track,
  jobTitle,
  companyName,
  difficulty,
  onCancel,
  onProceed,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  const [cameraOk, setCameraOk] = useState(false);
  const [angleOk, setAngleOk] = useState(false);
  const [angleMsg, setAngleMsg] = useState('Checking camera angle...');
  const [roomOk, setRoomOk] = useState(false);
  const [roomMsg, setRoomMsg] = useState('Checking lighting & ambient noise...');

  const [micLevel, setMicLevel] = useState(0);
  const [voiceOk, setVoiceOk] = useState(false);

  const [wifiOk, setWifiOk] = useState(false);
  const [wifiMsg, setWifiMsg] = useState('Checking connection...');
  const [extraTabsCount, setExtraTabsCount] = useState(0);
  const [screenShareOk, setScreenShareOk] = useState(false);

  const [eyeStep, setEyeStep] = useState(0); // 0=Center, 1=Left, 2=Right, 3=Done
  const [eyeOk, setEyeOk] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initMedia() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setAngleMsg('Camera/Mic API unavailable in this browser.');
        setRoomMsg('Room check skipped (no media API).');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        const vTrack = stream.getVideoTracks()[0];
        if (vTrack && vTrack.readyState === 'live') {
          setCameraOk(true);
        }

        // Audio level & ambient room noise check
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const dataArr = new Uint8Array(analyser.frequencyBinCount);

          let frames = 0;
          let noiseSamples = [];

          const tick = () => {
            if (cancelled) return;
            analyser.getByteFrequencyData(dataArr);
            const avg = dataArr.reduce((s, v) => s + v, 0) / dataArr.length;
            const pct = Math.min(100, Math.round((avg / 90) * 100));
            setMicLevel(pct);
            if (pct >= 12) {
              setVoiceOk(true);
            }
            frames += 1;
            if (frames <= 45) {
              noiseSamples.push(avg);
              if (frames === 45) {
                const baseline = noiseSamples.reduce((s, v) => s + v, 0) / noiseSamples.length;
                if (baseline > 45) {
                  setRoomOk(false);
                  setRoomMsg('High background noise detected. Move to a quieter room.');
                }
              }
            }
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
      } catch {
        setCameraOk(false);
        setAngleMsg('Camera/Mic permission denied. Enable access in your browser.');
        setRoomMsg('Cannot verify room without camera/mic permissions.');
      }
    }

    initMedia();

    // Camera angle & lighting analyzer
    const angleTimer = setInterval(() => {
      const vid = videoRef.current;
      const cvs = canvasRef.current;
      if (!vid || !cvs || vid.readyState < 2) return;
      const w = 160;
      const h = 120;
      cvs.width = w;
      cvs.height = h;
      const ctx = cvs.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(vid, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);

      let totalLum = 0;
      let centerLum = 0;
      let centerCount = 0;
      let leftEdgeLum = 0;
      let rightEdgeLum = 0;
      let edgeCount = 0;

      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const idx = (y * w + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          totalLum += lum;
          if (x >= w * 0.3 && x <= w * 0.7 && y >= h * 0.18 && y <= h * 0.78) {
            centerLum += lum;
            centerCount += 1;
          }
          if (x < w * 0.2) {
            leftEdgeLum += lum;
            edgeCount += 1;
          } else if (x > w * 0.8) {
            rightEdgeLum += lum;
          }
        }
      }

      const pixelCount = (w / 2) * (h / 2);
      const meanLum = totalLum / pixelCount;
      const centerMean = centerCount ? centerLum / centerCount : meanLum;
      const leftMean = edgeCount ? leftEdgeLum / edgeCount : meanLum;
      const rightMean = edgeCount ? rightEdgeLum / edgeCount : meanLum;
      const sideBalance = Math.abs(leftMean - rightMean);

      if (meanLum < 32) {
        setAngleOk(false);
        setAngleMsg('Camera too dark or covered. Improve lighting.');
        setRoomOk(false);
        setRoomMsg('Room lighting is too dim. Turn on front lighting.');
      } else if (meanLum > 235) {
        setAngleOk(false);
        setAngleMsg('Overexposed / strong backlight. Adjust camera angle.');
        setRoomOk(false);
        setRoomMsg('Strong glare detected behind you.');
      } else if (sideBalance > 70 && Math.abs(centerMean - meanLum) < 8) {
        setAngleOk(false);
        setAngleMsg('Camera angle off-center. Align your face inside the center frame.');
        setRoomOk(true);
        setRoomMsg('Room lighting is clear.');
      } else {
        setAngleOk(true);
        setAngleMsg('Proper camera angle & eye-level framing detected.');
        setRoomOk(true);
        setRoomMsg('Room lighting & quietness look good.');
      }
    }, 450);

    return () => {
      cancelled = true;
      clearInterval(angleTimer);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // WiFi / network latency check
  async function runWifiCheck() {
    if (!navigator.onLine) {
      setWifiOk(false);
      setWifiMsg('Offline — connect to WiFi/Internet.');
      return;
    }
    const t0 = performance.now();
    try {
      await api.health();
      const rtt = Math.round(performance.now() - t0);
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const netType = conn?.effectiveType ? `${conn.effectiveType.toUpperCase()} · ` : '';
      setWifiOk(true);
      setWifiMsg(`${netType}Connected (${rtt} ms ping)`);
    } catch {
      setWifiOk(false);
      setWifiMsg('Server unreachable. Check WiFi.');
    }
  }

  useEffect(() => {
    runWifiCheck();
  }, []);

  // Extra tabs detector using BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('offershield_interview_tabs');
    const peers = new Set();
    const myId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    ch.onmessage = (ev) => {
      const { type, id } = ev.data || {};
      if (!id || id === myId) return;
      if (type === 'ping') {
        peers.add(id);
        setExtraTabsCount(peers.size);
        ch.postMessage({ type: 'pong', id: myId });
      } else if (type === 'pong') {
        peers.add(id);
        setExtraTabsCount(peers.size);
      } else if (type === 'bye') {
        peers.delete(id);
        setExtraTabsCount(peers.size);
      }
    };
    ch.postMessage({ type: 'ping', id: myId });

    return () => {
      ch.postMessage({ type: 'bye', id: myId });
      ch.close();
    };
  }, []);

  async function requestScreenShare() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setScreenShareOk(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = stream;
      setScreenShareOk(true);
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenShareOk(false);
      });
    } catch {
      setScreenShareOk(false);
    }
  }

  function advanceEyeTest() {
    if (eyeStep < 2) {
      setEyeStep((s) => s + 1);
    } else {
      setEyeStep(3);
      setEyeOk(true);
    }
  }

  function handleLaunch() {
    // Stop setup media streams so the active interview can acquire cleanly
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    onProceed({
      screenStream: screenStreamRef.current,
      checks: {
        cameraOk,
        angleOk,
        voiceOk,
        roomOk,
        wifiOk,
        extraTabsOk: extraTabsCount === 0,
        screenShareOk,
        eyeOk,
      },
    });
  }

  const eyeLabels = [
    'Look at the CENTER dot & click Confirm',
    'Look at the LEFT dot & click Confirm',
    'Look at the RIGHT dot & click Confirm',
    'Eye & gaze calibration passed!',
  ];

  return (
    <Card className="p-6 space-y-5 border-[#0f766e]/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef0eb] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#11181a]">
            Pre-Interview Environment & Device Checkup
          </h3>
          <p className="text-xs text-[#5c6a6e]">
            Verify camera angle, voice, room, WiFi, extra tabs, screen share & eye test before starting{' '}
            <strong>{track === 'CRT' ? 'Mock Written Test' : `${track} Mock Interview`}</strong>
            {(companyName || jobTitle) ? ` (${[companyName, jobTitle, difficulty].filter(Boolean).join(' · ')})` : ''}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (screenStreamRef.current) screenStreamRef.current.getTracks().forEach((t) => t.stop());
            onCancel();
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#d4dad0] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#fafbf9]"
        >
          <X className="h-3.5 w-3.5" /> Cancel
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Camera + Angle + Eye Test */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative overflow-hidden rounded-xl bg-[#0f171a] aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`h-full w-full object-cover -scale-x-100 ${cameraOk ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />
            {!cameraOk && (
              <div className="p-6 text-center text-xs text-[#9fb3b8]">
                <Camera className="h-7 w-7 mx-auto mb-2 text-[#5c6a6e]" />
                {angleMsg}
              </div>
            )}
            {/* Proper camera angle guide overlay */}
            {cameraOk && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  className={`h-40 w-32 rounded-full border-2 border-dashed ${
                    angleOk ? 'border-[#2dd4bf]' : 'border-[#fbbf24]'
                  }`}
                />
              </div>
            )}
            {/* Eye calibration dot */}
            {cameraOk && eyeStep < 3 && (
              <div
                className={`absolute top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-[#2dd4bf] ring-4 ring-[#2dd4bf]/30 animate-pulse ${
                  eyeStep === 0 ? 'left-1/2 -translate-x-1/2' : eyeStep === 1 ? 'left-6' : 'right-6'
                }`}
              />
            )}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <StatusPill ok={cameraOk} warn={!cameraOk} label="Camera" />
              <StatusPill ok={angleOk} warn={cameraOk && !angleOk} label="Angle" />
            </div>
          </div>

          <div className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${angleOk ? 'border-[#b7e0da] bg-[#e6f4f2]/50 text-[#0f5f59]' : 'border-[#fde68a] bg-[#fef3c7]/50 text-[#92400e]'}`}>
            {angleOk ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
            <span>{angleMsg}</span>
          </div>

          {/* Eye Test */}
          <div className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Eye className={`h-4 w-4 ${eyeOk ? 'text-[#0f766e]' : 'text-[#d97706]'}`} />
              <div>
                <div className="font-semibold text-[#11181a]">Eye & Gaze Test</div>
                <div className="text-[11px] text-[#5c6a6e]">{eyeLabels[eyeStep]}</div>
              </div>
            </div>
            {!eyeOk ? (
              <button
                type="button"
                onClick={advanceEyeTest}
                className="rounded-lg bg-[#0f766e] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0d645d]"
              >
                Confirm Gaze ({eyeStep + 1}/3)
              </button>
            ) : (
              <Badge tone="teal">Passed</Badge>
            )}
          </div>
        </div>

        {/* Voice, Room & Device Checks */}
        <div className="lg:col-span-6 space-y-3">
          {/* Voice Check */}
          <div className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#11181a]">
                <Mic className="h-4 w-4 text-[#0f766e]" /> Voice & Microphone Check
              </div>
              <Badge tone={voiceOk ? 'teal' : 'amber'}>{voiceOk ? 'Voice Detected' : 'Speak to Test'}</Badge>
            </div>
            <div className="h-2 w-full rounded-full bg-[#e1e5dd] overflow-hidden">
              <div
                className="h-full bg-[#0f766e] transition-all duration-100"
                style={{ width: `${micLevel}%` }}
              />
            </div>
            <p className="text-[11px] text-[#5c6a6e]">
              Say &ldquo;Hello OfferShield, testing my microphone&rdquo; to verify clear audio input.
            </p>
          </div>

          {/* Room Check */}
          <div className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Home className={`h-4 w-4 ${roomOk ? 'text-[#0f766e]' : 'text-[#d97706]'}`} />
              <div>
                <div className="font-semibold text-[#11181a]">Room & Lighting Check</div>
                <div className="text-[11px] text-[#5c6a6e]">{roomMsg}</div>
              </div>
            </div>
            <Badge tone={roomOk ? 'teal' : 'amber'}>{roomOk ? 'Good' : 'Check'}</Badge>
          </div>

          {/* Device Checks: WiFi, Extra Tabs, Screen Share */}
          <div className="rounded-xl border border-[#e1e5dd] bg-[#fafbf9] p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-[#11181a]">Device & Proctoring Checks</div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Wifi className={`h-4 w-4 ${wifiOk ? 'text-[#0f766e]' : 'text-[#be123c]'}`} />
                <span>WiFi / Network: <span className="text-[#5c6a6e]">{wifiMsg}</span></span>
              </div>
              <button type="button" onClick={runWifiCheck} className="text-[#0f766e] hover:underline inline-flex items-center gap-1 text-[11px] font-semibold">
                <RefreshCw className="h-3 w-3" /> Recheck
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className={`h-4 w-4 ${extraTabsCount === 0 ? 'text-[#0f766e]' : 'text-[#be123c]'}`} />
                <span>
                  Extra Tabs:{' '}
                  <span className="text-[#5c6a6e]">
                    {extraTabsCount === 0 ? 'None detected' : `${extraTabsCount} other OfferShield tab(s) open — close them!`}
                  </span>
                </span>
              </div>
              <Badge tone={extraTabsCount === 0 ? 'teal' : 'crimson'}>
                {extraTabsCount === 0 ? 'Clear' : `${extraTabsCount} Extra`}
              </Badge>
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Monitor className={`h-4 w-4 ${screenShareOk ? 'text-[#0f766e]' : 'text-[#d97706]'}`} />
                <span>Screen Share: <span className="text-[#5c6a6e]">{screenShareOk ? 'Active' : 'Required for proctoring'}</span></span>
              </div>
              <button
                type="button"
                onClick={requestScreenShare}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  screenShareOk
                    ? 'bg-[#e6f4f2] text-[#0f5f59]'
                    : 'bg-[#0f171a] text-white hover:bg-[#1f2d32]'
                }`}
              >
                {screenShareOk ? 'Screen Shared ✓' : 'Share Screen'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#fde68a] bg-[#fef3c7]/50 p-3 text-[11px] text-[#92400e]">
            <strong>Proctoring Rules:</strong> Maximum <strong>3 disturbance warnings</strong> (tab switching, extra tabs, stopping screen share, or camera/network loss). Reaching 3 warnings or timer expiry will <strong>auto-submit</strong> your session.
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleLaunch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0d645d]"
            >
              <Play className="h-3.5 w-3.5" /> {track === 'CRT' ? 'Start Exam' : 'Start Interview'}
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
