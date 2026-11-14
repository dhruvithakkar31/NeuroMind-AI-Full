// src/pages/LiveEEG.tsx
import { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Radio, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import api from "../services/api";

const EEG_CHANNELS = [
  'Fp1', 'Fp2', 'F3', 'F4', 'F7', 'F8', 'C3', 'C4', 'T3', 'T4',
  'P3', 'P4', 'O1', 'O2', 'Fz', 'Cz', 'Pz', 'T5', 'T6'
];

const EEG_BANDS = [
  { name: 'Delta', range: '0.5–4 Hz', c: '#6366f1' },
  { name: 'Theta', range: '4–8 Hz', c: '#8b5cf6' },
  { name: 'Alpha', range: '8–13 Hz', c: '#06b6d4' },
  { name: 'Beta',  range: '13–30 Hz', c: '#10b981' },
  { name: 'Gamma', range: '30–100 Hz', c: '#f59e0b' },
];

export default function LiveEEG() {
  const [recordings, setRecordings] = useState<any[]>([]);
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [channels, setChannels] = useState<string[]>(['Fp1', 'Fp2', 'F3', 'F4']);
  const [duration, setDuration] = useState(10);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => { loadRecordings(); }, []);
  
  async function loadRecordings() {
    setError(null);
    try {
      const r = await api.get("/api/recordings");
      const list = r.data || [];
      setRecordings(list);
      if (list.length > 0) setSelectedRec(list[0]);
    } catch (e: any) {
      setError(e?.response?.status === 404 
        ? 'Recordings endpoint not found on backend.' 
        : 'Failed to load recordings.');
    }
  }

  useEffect(() => {
    if (!selectedRec) return;
    loadData();
  }, [selectedRec, channels, duration, offset]);

  async function loadData() {
    if (!selectedRec?.id) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const chParam = channels.length > 0 ? `&channels=${channels.join(',')}` : '';
      const url = `/api/modules/m45/stream/${selectedRec.id}?start_sec=${offset}&duration_sec=${duration}${chParam}`;
      const res = await api.get(url, { signal: controller.signal });
      
      // रिस्पॉन्स शेप को DigitalTwin की तरह हैंडल करो
      const payload = res.data;
      if (!payload) {
        setError('Empty response from backend.');
        setData(null);
        return;
      }
      setData(payload);
    } catch (e: any) {
      if (e?.name === 'AbortError' || e?.code === 'ERR_CANCELED') return;
      const status = e?.response?.status;
      setError(status === 404 
        ? `Signal endpoint not found for recording id ${selectedRec.id}.`
        : status === 422 
        ? 'Invalid request parameters.'
        : `Failed to load signal (${status || 'network error'}).`);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { 
    if (data) drawCanvas(); 
  }, [data]);

  function drawCanvas() {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 0.5;
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    
    // रिस्पॉन्स के विभिन्न संभावित शेप्स को हैंडल करो
    const signals = data?.signals || data?.data || data?.channels || data?.samples;
    if (!signals || typeof signals !== 'object') return;
    
    const chNames = Object.keys(signals);
    if (chNames.length === 0) return;
    
    const perChH = H / Math.max(chNames.length, 1);
    const colors = ['#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6'];
    
    chNames.forEach((ch, i) => {
      const signal = signals[ch];
      if (!Array.isArray(signal) || signal.length === 0) return;
      
      const color = colors[i % colors.length];
      ctx.strokeStyle = color; ctx.lineWidth = 1.2;
      ctx.beginPath();
      const yBase = perChH * (i + 0.5);
      const amp = perChH * 0.35;
      const maxAbs = Math.max(...signal.map((v: number) => Math.abs(v)), 1);
      
      signal.forEach((v: number, j: number) => {
        const x = (j / signal.length) * W;
        const y = yBase - (v / maxAbs) * amp;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      
      ctx.fillStyle = color; ctx.font = '11px monospace';
      ctx.fillText(ch, 5, perChH * i + 15);
    });
  }

  function toggleChannel(c: string) {
    setChannels(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);
  }

  useEffect(() => { setOffset(0); }, [selectedRec, duration]);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Radio className="text-violet-500" size={22} /> Live EEG
          </h1>
          <p className="text-xs text-slate-500">
            Real-time electroencephalogram visualization · Research/education only — not a medical device
          </p>
        </div>
        <button onClick={loadRecordings}
          className="text-xs border rounded-lg px-3 py-1.5 flex items-center gap-1.5 hover:bg-slate-50">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">Recording</label>
          <select 
            value={selectedRec?.id || ''} 
            onChange={e => {
              const rec = recordings.find(r => String(r.id) === e.target.value);
              if (rec) setSelectedRec(rec);
            }}
            className="w-full border rounded-lg px-2 py-1.5 text-sm">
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
            <button className="flex-1 border rounded-lg p-1.5 bg-violet-50"><Play size={14} /></button>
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

      <div className="border rounded-lg overflow-hidden bg-black" style={{ minHeight: '400px' }}>
        {loading ? (
          <div className="h-96 flex items-center justify-center text-white text-sm gap-2">
            <Loader2 size={16} className="animate-spin" /> Loading EEG signal...
          </div>
        ) : error ? (
          <div className="h-96 flex flex-col items-center justify-center text-white p-6">
            <AlertCircle className="text-rose-400 mb-2" size={32} />
            <p className="text-sm font-semibold mb-1">Error</p>
            <p className="text-xs text-slate-300 text-center max-w-md">{error}</p>
            <button onClick={loadData}
              className="mt-3 px-3 py-1.5 text-xs bg-violet-600 text-white rounded-lg">Retry</button>
          </div>
        ) : !selectedRec ? (
          <div className="h-96 flex flex-col items-center justify-center text-white p-6">
            <Radio className="text-slate-500 mb-2" size={32} />
            <p className="text-sm font-semibold">No EEG recordings available</p>
            <p className="text-xs text-slate-400 mt-1">Upload an EDF file to start monitoring.</p>
          </div>
        ) : (
          <canvas ref={canvasRef} width={1000} height={400} className="w-full" />
        )}
      </div>

      {selectedRec && (
        <div className="text-xs text-slate-500 grid grid-cols-4 gap-3">
          <div>Recording: <b>{selectedRec.filename || selectedRec.name || selectedRec.id}</b></div>
          <div>ID: <b>{selectedRec.id}</b></div>
          <div>Modality: <b>{selectedRec.modality || 'eeg'}</b></div>
          <div>Duration: <b>{selectedRec.duration || 'N/A'}s</b></div>
        </div>
      )}

      <div className="border-t pt-3">
        <p className="text-xs font-semibold text-slate-600 mb-2">EEG Frequency Bands</p>
        <div className="grid grid-cols-5 gap-2 text-xs">
          {EEG_BANDS.map(b => (
            <div key={b.name} className="border rounded-lg p-2">
              <div className="w-3 h-3 rounded mb-1" style={{ background: b.c }} />
              <div className="font-semibold">{b.name}</div><div className="text-slate-500">{b.range}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}