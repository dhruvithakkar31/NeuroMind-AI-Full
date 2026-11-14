// src/pages/DigitalTwin.tsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { Brain, Heart, Cpu, Activity, AlertCircle, Loader2, RefreshCw, SkipBack, SkipForward, Play, Pause, Settings } from 'lucide-react';
import api from '../services/api';
import DigitalTwinSimulation from './DigitalTwinSimulation';

// === Constants ===
const EEG_CHANNELS = [
  'Fp1', 'Fp2', 'F3', 'F4', 'F7', 'F8', 'C3', 'C4', 'T3', 'T4',
  'P3', 'P4', 'O1', 'O2', 'Fz', 'Cz', 'Pz', 'T5', 'T6'
];

const ECG_LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];

const EEG_BANDS = [
  { name: 'Delta', range: '0.5–4 Hz', c: '#6366f1' },
  { name: 'Theta', range: '4–8 Hz', c: '#8b5cf6' },
  { name: 'Alpha', range: '8–13 Hz', c: '#06b6d4' },
  { name: 'Beta',  range: '13–30 Hz', c: '#10b981' },
  { name: 'Gamma', range: '30–45 Hz', c: '#f59e0b' },
];

type Tab = 'eeg' | 'ecg' | 'simulation';
type ErrorState = { status: number; message: string } | null;

export default function DigitalTwin() {
  const [activeTab, setActiveTab] = useState<Tab>('eeg');
  const [recordings, setRecordings] = useState<any[]>([]);
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [loadingRec, setLoadingRec] = useState(false);

  const [channels, setChannels] = useState<string[]>(['Fp1', 'Fp2', 'F3', 'F4']);
  const [leads, setLeads] = useState<string[]>(['I', 'II']);
  const [duration, setDuration] = useState(10);
  const [offset, setOffset] = useState(0);
  const [signalData, setSignalData] = useState<any>(null);
  const [loadingSignal, setLoadingSignal] = useState(false);
  const [error, setError] = useState<ErrorState>(null);
  const [hasECG, setHasECG] = useState<boolean | null>(null);
  const [meta, setMeta] = useState<any>(null);
  const [playing, setPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // === Load recordings ===
  const loadRecordings = useCallback(async () => {
    setLoadingRec(true);
    try {
      const r = await api.get("/api/recordings");
      const list = r.data || [];
      setRecordings(list);
      if (list.length > 0) setSelectedRec(list[0]);
    } catch (e: any) {
      console.error('loadRecordings failed:', e);
    } finally {
      setLoadingRec(false);
    }
  }, []);

  useEffect(() => { loadRecordings(); }, [loadRecordings]);

  // === Load signal when selection/params change ===
  useEffect(() => {
    if (!selectedRec?.id) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingSignal(true);
    setError(null);
    if (activeTab === 'ecg') setHasECG(null);

    (async () => {
      try {
        const chanList = activeTab === 'eeg' ? channels : leads;
        const chParam = chanList.length > 0 ? `&channels=${chanList.join(',')}` : '';
        const url = `/api/modules/m45/stream/${selectedRec.id}?start_sec=${offset}&duration_sec=${duration}${chParam}`;
        const res = await api.get(url, { signal: controller.signal });
        const payload = res.data;

        if (!payload) {
          setError({ status: 0, message: 'Empty response from backend.' });
          setSignalData(null);
          return;
        }

        // Detect available signals
        const signals = payload.signals || payload.data || payload.channels || payload.samples || {};
        const chNames = Object.keys(signals);

        if (activeTab === 'ecg') {
          // Check if recording has ECG channels
          const ecgChannels = chNames.filter(c =>
            ECG_LEADS.includes(c) ||
            /^lead\s*[iiv]+/i.test(c) ||
            /^v\d+$/i.test(c) ||
            /ecg/i.test(c)
          );

          if (chNames.length > 0 && ecgChannels.length === 0) {
            setHasECG(false);
            setSignalData(null);
            setMeta(payload.meta || payload.metadata || null);
            return;
          }

          setHasECG(true);
        }

        setSignalData(payload);
        setMeta(payload.meta || payload.metadata || null);
      } catch (e: any) {
        if (e?.name === 'AbortError' || e?.code === 'ERR_CANCELED') return;
        const status = e?.response?.status || 0;
        const msg = status === 404
          ? `Signal endpoint not found for recording id ${selectedRec.id}.`
          : status === 422
          ? 'Invalid parameters (offset/duration).'
          : status >= 500
          ? 'Backend error while reading EDF file.'
          : 'Failed to load signal.';
        setError({ status, message: msg });
        setSignalData(null);
      } finally {
        setLoadingSignal(false);
      }
    })();

    return () => controller.abort();
  }, [selectedRec, channels, leads, duration, offset, activeTab]);

  // === Draw canvas when data changes ===
  useEffect(() => {
    if (!signalData?.signals && !signalData?.data && !signalData?.channels && !signalData?.samples) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const raf = requestAnimationFrame(() => drawCanvas(canvas, signalData));
    return () => cancelAnimationFrame(raf);
  }, [signalData, activeTab]);

  function drawCanvas(canvas: HTMLCanvasElement, payload: any) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;

    // Background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 0.5;
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Get signals (handle multiple response shapes)
    const signals = payload.signals || payload.data || payload.channels || payload.samples;
    if (!signals || typeof signals !== 'object') return;

    const chNames = Object.keys(signals);
    if (chNames.length === 0) return;

    const perChH = H / Math.max(chNames.length, 1);
    const colors = activeTab === 'eeg'
      ? ['#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6']
      : ['#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#3b82f6'];

    chNames.forEach((ch, i) => {
      const signal = signals[ch];
      if (!Array.isArray(signal) || signal.length === 0) return;

      const color = colors[i % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = activeTab === 'eeg' ? 1.2 : 1.5;
      ctx.beginPath();

      const yBase = perChH * (i + 0.5);
      const amp = perChH * 0.35;
      const maxAbs = Math.max(...signal.map((v: number) => Math.abs(v)), 1e-6);

      signal.forEach((v: number, j: number) => {
        const x = (j / signal.length) * W;
        const y = yBase - (v / maxAbs) * amp;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Channel label
      ctx.fillStyle = color;
      ctx.font = '11px monospace';
      ctx.fillText(ch, 5, perChH * i + 15);
    });

    // X-axis label
    ctx.fillStyle = '#888';
    ctx.font = '10px monospace';
    ctx.fillText('Time (s)', W - 60, H - 5);
  }

  // === Handlers ===
  function toggleChannel(c: string) {
    setChannels(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);
  }
  function toggleLead(l: string) {
    setLeads(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l]);
  }

  // Reset offset when recording or duration changes
  useEffect(() => { setOffset(0); }, [selectedRec, duration, activeTab]);

  // === Render ===
  return (
    <div className="p-6 space-y-4">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="text-violet-600" size={26} /> Digital Twin
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Integrated neuro-monitoring and simulation · Research/education only — not a medical device
          </p>
        </div>
        <button onClick={loadRecordings}
          className="text-xs border rounded-lg px-3 py-1.5 flex items-center gap-1.5 hover:bg-slate-50">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Tab navigation */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-1">
          <TabButton active={activeTab === 'eeg'} onClick={() => setActiveTab('eeg')} icon={<Brain size={14} />} label="EEG" color="violet" />
          <TabButton active={activeTab === 'ecg'} onClick={() => setActiveTab('ecg')} icon={<Heart size={14} />} label="ECG" color="rose" />
          <TabButton active={activeTab === 'simulation'} onClick={() => setActiveTab('simulation')} icon={<Cpu size={14} />} label="Simulation" color="indigo" />
        </nav>
      </div>

      {/* === EEG TAB === */}
      {activeTab === 'eeg' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Recording</label>
              <select
                value={selectedRec?.id || ''}
                onChange={e => {
                  const rec = recordings.find(r => String(r.id) === e.target.value);
                  if (rec) setSelectedRec(rec);
                }}
                className="w-full border rounded-lg px-2 py-1.5 text-sm"
              >
                {recordings.length === 0 ? <option value="">No recordings</option>
                  : recordings.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.filename || r.name || `Recording ${r.id}`}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Time Window</label>
              <select value={duration} onChange={e => setDuration(+e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-sm">
                <option value={5}>5s</option><option value={10}>10s</option><option value={30}>30s</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Offset: {offset.toFixed(1)}s</label>
              <div className="flex gap-1">
                <button onClick={() => setOffset(Math.max(0, offset - duration))} className="flex-1 border rounded-lg p-1.5"><SkipBack size={14} /></button>
                <button onClick={() => setPlaying(!playing)} className="flex-1 border rounded-lg p-1.5 bg-violet-50">{playing ? <Pause size={14} /> : <Play size={14} />}</button>
                <button onClick={() => setOffset(offset + duration)} className="flex-1 border rounded-lg p-1.5"><SkipForward size={14} /></button>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">
              EEG Channels (10-20 system) — {channels.length} selected
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EEG_CHANNELS.map(c => {
                const active = channels.includes(c);
                return <button key={c} onClick={() => toggleChannel(c)}
                  className={`px-2.5 py-1 rounded-full text-xs border ${active ? 'bg-violet-600 text-white border-violet-600' : 'border-slate-300 text-slate-600'}`}>{c}</button>;
              })}
            </div>
          </div>

          <ChartContainer
            loading={loadingSignal}
            error={error}
            hasData={!!signalData?.signals}
            hasRec={!!selectedRec}
            canvasRef={canvasRef}
            emptyMessage="No EEG recordings available"
            emptyHint="Upload an EDF file with EEG modality to start"
            accentColor="violet"
            icon={<Brain size={32} />}
            retry={loadRecordings}
          />

          {meta && (
            <div className="text-xs text-slate-500 grid grid-cols-4 gap-3">
              <div>Modality: <b>{meta.modality || 'eeg'}</b></div>
              <div>Channels: <b>{meta.n_channels || (signalData ? Object.keys(signalData.signals || {}).length : 0)}</b></div>
              <div>Sample rate: <b>{meta.sample_rate || 'N/A'} Hz</b></div>
              <div>Duration: <b>{meta.duration || 'N/A'}s</b></div>
            </div>
          )}

          <BandDisplay bands={EEG_BANDS} title="EEG Frequency Bands (reference)" />
        </div>
      )}

      {/* === ECG TAB === */}
      {activeTab === 'ecg' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Recording</label>
              <select
                value={selectedRec?.id || ''}
                onChange={e => {
                  const rec = recordings.find(r => String(r.id) === e.target.value);
                  if (rec) setSelectedRec(rec);
                }}
                className="w-full border rounded-lg px-2 py-1.5 text-sm"
              >
                {recordings.length === 0 ? <option value="">No recordings</option>
                  : recordings.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.filename || r.name || `Recording ${r.id}`}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Time Window</label>
              <select value={duration} onChange={e => setDuration(+e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-sm">
                <option value={5}>5s</option><option value={10}>10s</option><option value={30}>30s</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Offset: {offset.toFixed(1)}s</label>
              <div className="flex gap-1">
                <button onClick={() => setOffset(Math.max(0, offset - duration))} className="flex-1 border rounded-lg p-1.5"><SkipBack size={14} /></button>
                <button onClick={() => setPlaying(!playing)} className="flex-1 border rounded-lg p-1.5 bg-rose-50">{playing ? <Pause size={14} /> : <Play size={14} />}</button>
                <button onClick={() => setOffset(offset + duration)} className="flex-1 border rounded-lg p-1.5"><SkipForward size={14} /></button>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">
              ECG Leads — {leads.length} selected
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ECG_LEADS.map(l => {
                const active = leads.includes(l);
                return <button key={l} onClick={() => toggleLead(l)}
                  className={`px-2.5 py-1 rounded-full text-xs border ${active ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-300 text-slate-600'}`}>{l}</button>;
              })}
            </div>
          </div>

          {/* ECG chart with modality check */}
          <div className="border rounded-lg overflow-hidden bg-black" style={{ minHeight: '400px' }}>
            {loadingSignal ? (
              <div className="h-96 flex items-center justify-center text-white text-sm gap-2">
                <Loader2 size={16} className="animate-spin" /> Loading ECG signal...
              </div>
            ) : error ? (
              <div className="h-96 flex flex-col items-center justify-center text-white p-6">
                <AlertCircle className="text-rose-400 mb-2" size={32} />
                <p className="text-sm font-semibold mb-1">Error {error.status || 'X'}</p>
                <p className="text-xs text-slate-300 text-center max-w-md">{error.message}</p>
                <button onClick={() => { setError(null); setOffset(o => o); }}
                  className="mt-3 px-3 py-1.5 text-xs bg-rose-600 text-white rounded-lg">Retry</button>
              </div>
            ) : hasECG === false ? (
              <div className="h-96 flex flex-col items-center justify-center text-white p-6">
                <AlertCircle className="text-amber-400 mb-2" size={32} />
                <p className="text-sm font-semibold mb-1">No ECG channels in this recording</p>
                <p className="text-xs text-slate-300 text-center max-w-md mt-1">
                  Recording "{selectedRec?.filename || selectedRec?.name}" does not contain ECG leads
                  (Lead I, II, III, V1–V6). It appears to be an EEG recording.
                  Please select a recording that contains ECG channels.
                </p>
              </div>
            ) : !selectedRec ? (
              <div className="h-96 flex flex-col items-center justify-center text-white p-6">
                <Heart className="text-slate-500 mb-2" size={32} />
                <p className="text-sm font-semibold">No ECG recordings available</p>
                <p className="text-xs text-slate-400 mt-1">Upload an EDF file with ECG modality.</p>
              </div>
            ) : signalData?.signals && Object.keys(signalData.signals).length > 0 ? (
              <canvas ref={canvasRef} width={1000} height={400} className="w-full" />
            ) : (
              <div className="h-96 flex items-center justify-center text-white text-sm">
                No signal samples received. Verify the backend EDF reader.
              </div>
            )}
          </div>

          {meta && (
            <div className="text-xs text-slate-500 grid grid-cols-4 gap-3">
              <div>Modality: <b>{meta.modality || 'ecg'}</b></div>
              <div>Leads: <b>{meta.n_channels || (signalData ? Object.keys(signalData.signals || {}).length : 0)}</b></div>
              <div>Sample rate: <b>{meta.sample_rate || 'N/A'} Hz</b></div>
              <div>Duration: <b>{meta.duration || 'N/A'}s</b></div>
            </div>
          )}

          <div className="border-t pt-3">
            <p className="text-xs font-semibold text-slate-600 mb-2">ECG Intervals (reference)</p>
            <div className="grid grid-cols-5 gap-2 text-xs">
              {[
                { name: 'P Wave', dur: '80 ms', c: '#10b981' },
                { name: 'PR', dur: '120–200 ms', c: '#3b82f6' },
                { name: 'QRS', dur: '80–120 ms', c: '#f59e0b' },
                { name: 'QT', dur: '350–440 ms', c: '#ec4899' },
                { name: 'ST', dur: '80–120 ms', c: '#8b5cf6' },
              ].map(b => (
                <div key={b.name} className="border rounded-lg p-2">
                  <div className="w-3 h-3 rounded mb-1" style={{ background: b.c }} />
                  <div className="font-semibold">{b.name}</div>
                  <div className="text-slate-500">{b.dur}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === SIMULATION TAB === */}
      {activeTab === 'simulation' && (
        <DigitalTwinSimulation />
      )}
    </div>
  );
}

// === Helper Components ===

function TabButton({ active, onClick, icon, label, color }: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  color: 'violet' | 'rose' | 'indigo';
}) {
  const colorMap = {
    violet: 'border-violet-600 text-violet-700 bg-violet-50',
    rose: 'border-rose-600 text-rose-700 bg-rose-50',
    indigo: 'border-indigo-600 text-indigo-700 bg-indigo-50',
  };
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
        active ? colorMap[color] : 'border-transparent text-slate-600 hover:text-slate-800 hover:bg-slate-50'
      }`}>
      {icon}
      {label}
    </button>
  );
}

function ChartContainer({ loading, error, hasData, hasRec, canvasRef, emptyMessage, emptyHint, accentColor, icon, retry }: {
  loading: boolean;
  error: ErrorState;
  hasData: boolean;
  hasRec: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  emptyMessage: string;
  emptyHint: string;
  accentColor: 'violet' | 'rose';
  icon: React.ReactNode;
  retry: () => void;
}) {
  return (
    <div className="border rounded-lg overflow-hidden bg-black" style={{ minHeight: '400px' }}>
      {loading ? (
        <div className="h-96 flex items-center justify-center text-white text-sm gap-2">
          <Loader2 size={16} className="animate-spin" /> Loading signal...
        </div>
      ) : error ? (
        <div className="h-96 flex flex-col items-center justify-center text-white p-6">
          <AlertCircle className={`mb-2 text-${accentColor}-400`} size={32} />
          <p className="text-sm font-semibold mb-1">Error {error.status || 'X'}</p>
          <p className="text-xs text-slate-300 text-center max-w-md">{error.message}</p>
          <button onClick={retry}
            className={`mt-3 px-3 py-1.5 text-xs bg-${accentColor}-600 text-white rounded-lg`}>
            Retry
          </button>
        </div>
      ) : !hasRec ? (
        <div className="h-96 flex flex-col items-center justify-center text-white p-6">
          {icon}
          <p className="text-sm font-semibold mt-2">{emptyMessage}</p>
          <p className="text-xs text-slate-400 mt-1">{emptyHint}</p>
        </div>
      ) : hasData ? (
        <canvas ref={canvasRef} width={1000} height={400} className="w-full" />
      ) : (
        <div className="h-96 flex items-center justify-center text-white text-sm">
          No signal samples received. Verify the backend EDF reader.
        </div>
      )}
    </div>
  );
}

function BandDisplay({ bands, title }: { bands: any[], title: string }) {
  return (
    <div className="border-t pt-3">
      <p className="text-xs font-semibold text-slate-600 mb-2">{title}</p>
      <div className="grid grid-cols-5 gap-2 text-xs">
        {bands.map(b => (
          <div key={b.name} className="border rounded-lg p-2">
            <div className="w-3 h-3 rounded mb-1" style={{ background: b.c }} />
            <div className="font-semibold">{b.name}</div>
            <div className="text-slate-500">{b.range}</div>
          </div>
        ))}
      </div>
    </div>
  );
}