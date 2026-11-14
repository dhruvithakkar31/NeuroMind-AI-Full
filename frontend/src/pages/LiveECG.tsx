// src/pages/LiveECG.tsx
import { useState, useEffect, useRef } from 'react';
import { Play, SkipBack, SkipForward, Heart, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import api from "../services/api";

const ECG_LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];

const ECG_INTERVALS = [
  { name: 'P Wave', dur: '80 ms', c: '#10b981' },
  { name: 'PR', dur: '120–200 ms', c: '#3b82f6' },
  { name: 'QRS', dur: '80–120 ms', c: '#f59e0b' },
  { name: 'QT', dur: '350–440 ms', c: '#ec4899' },
  { name: 'ST', dur: '80–120 ms', c: '#8b5cf6' },
];

export default function LiveECG() {
  const [recordings, setRecordings] = useState<any[]>([]);
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [leads, setLeads] = useState<string[]>(['I', 'II']);
  const [duration, setDuration] = useState(10);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasECG, setHasECG] = useState<boolean | null>(null);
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
        ? 'Recordings endpoint not found.' 
        : 'Failed to load recordings.');
    }
  }

  useEffect(() => {
    if (!selectedRec) return;
    loadData();
  }, [selectedRec, leads, duration, offset]);

  async function loadData() {
    if (!selectedRec?.id) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setHasECG(null);

    try {
      const chParam = leads.length > 0 ? `&channels=${leads.join(',')}` : '';
      const url = `/api/modules/m45/stream/${selectedRec.id}?start_sec=${offset}&duration_sec=${duration}${chParam}`;
      const res = await api.get(url, { signal: controller.signal });
      
      const payload = res.data;
      if (!payload) {
        setError('Empty response from backend.');
        setData(null);
        return;
      }
      
      // ईसीजी लीड्स वाले रिकॉर्डिंग है या नहीं यह जांचो
      const signals = payload.signals || payload.data || payload.channels || payload.samples || {};
      const chNames = Object.keys(signals);
      const ecgChannels = chNames.filter(c =>
        ECG_LEADS.includes(c) ||
        /^lead\s*[iiv]+/i.test(c) ||
        /^v\d+$/i.test(c) ||
        /ecg/i.test(c)
      );
      
      if (chNames.length > 0 && ecgChannels.length === 0) {
        // रिकॉर्डिंग में ईसीजी नहीं है
        setHasECG(false);
        setData(null);
        return;
      }
      
      setHasECG(true);
      setData(payload);
    } catch (e: any) {
      if (e?.name === 'AbortError' || e?.code === 'ERR_CANCELED') return;
      const status = e?.response?.status;
      setError(status === 404 
        ? `Signal endpoint not found for recording id ${selectedRec.id}.`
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
    
    const signals = data?.signals || data?.data || data?.channels || data?.samples;
    if (!signals || typeof signals !== 'object') return;
    
    const chNames = Object.keys(signals);
    if (chNames.length === 0) return;
    
    const perChH = H / Math.max(chNames.length, 1);
    const colors = ['#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#3b82f6'];
    
    chNames.forEach((ch, i) => {
      const signal = signals[ch];
      if (!Array.isArray(signal) || signal.length === 0) return;
      
      const color = colors[i % colors.length];
      ctx.strokeStyle = color; ctx.lineWidth = 1.5;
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
      
      ctx.fillStyle = color; ctx.font = '11px monospace';
      ctx.fillText(ch, 5, perChH * i + 15);
    });
  }

  function toggleLead(l: string) {
    setLeads(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l]);
  }

  useEffect(() => { setOffset(0); }, [selectedRec, duration]);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Heart className="text-rose-500" size={22} /> Live ECG
          </h1>
          <p className="text-xs text-slate-500">
            Real-time electrocardiogram visualization · Research/education only — not a medical device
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
            <button className="flex-1 border rounded-lg p-1.5 bg-rose-50"><Play size={14} /></button>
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

      <div className="border rounded-lg overflow-hidden bg-black" style={{ minHeight: '400px' }}>
        {loading ? (
          <div className="h-96 flex items-center justify-center text-white text-sm gap-2">
            <Loader2 size={16} className="animate-spin" /> Loading ECG signal...
          </div>
        ) : error ? (
          <div className="h-96 flex flex-col items-center justify-center text-white p-6">
            <AlertCircle className="text-rose-400 mb-2" size={32} />
            <p className="text-sm font-semibold mb-1">Error</p>
            <p className="text-xs text-slate-300 text-center max-w-md">{error}</p>
            <button onClick={loadData}
              className="mt-3 px-3 py-1.5 text-xs bg-rose-600 text-white rounded-lg">Retry</button>
          </div>
        ) : hasECG === false ? (
          <div className="h-96 flex flex-col items-center justify-center text-white p-6">
            <AlertCircle className="text-amber-400 mb-2" size={32} />
            <p className="text-sm font-semibold">ECG data unavailable in this recording</p>
            <p className="text-xs text-slate-400 mt-1 text-center max-w-md">
              Recording "{selectedRec?.filename || selectedRec?.name}" does not contain ECG leads 
              (Lead I, II, III, V1–V6). It may be an EEG recording. 
              Please select a recording that contains ECG channels, or use the Live EEG page.
            </p>
          </div>
        ) : !selectedRec ? (
          <div className="h-96 flex flex-col items-center justify-center text-white p-6">
            <Heart className="text-slate-500 mb-2" size={32} />
            <p className="text-sm font-semibold">No ECG recordings available</p>
            <p className="text-xs text-slate-400 mt-1">Upload an EDF file with ECG modality.</p>
          </div>
        ) : (
          <canvas ref={canvasRef} width={1000} height={400} className="w-full" />
        )}
      </div>

      {selectedRec && (
        <div className="text-xs text-slate-500 grid grid-cols-4 gap-3">
          <div>Recording: <b>{selectedRec.filename || selectedRec.name || selectedRec.id}</b></div>
          <div>ID: <b>{selectedRec.id}</b></div>
          <div>Modality: <b>{selectedRec.modality || 'ecg'}</b></div>
          <div>Duration: <b>{selectedRec.duration || 'N/A'}s</b></div>
        </div>
      )}

      <div className="border-t pt-3">
        <p className="text-xs font-semibold text-slate-600 mb-2">ECG Intervals (reference)</p>
        <div className="grid grid-cols-5 gap-2 text-xs">
          {ECG_INTERVALS.map(b => (
            <div key={b.name} className="border rounded-lg p-2">
              <div className="w-3 h-3 rounded mb-1" style={{ background: b.c }} />
              <div className="font-semibold">{b.name}</div><div className="text-slate-500">{b.dur}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}