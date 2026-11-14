// src/pages/DigitalTwin.tsx
import { useState, useEffect, useRef } from "react";
import { Play, RotateCcw, Save, Loader2, AlertCircle } from "lucide-react";
import api from "../services/api";
import Brain3DViewer from "../components/Brain3DViewer";

type Mode = "eeg" | "ecg" | "simulation";

const BANDS = [
  { name: "Delta", range: "0.5-4 Hz", color: "#6366F1" },
  { name: "Theta", range: "4-8 Hz", color: "#8B5CF6" },
  { name: "Alpha", range: "8-13 Hz", color: "#3B82F6" },
  { name: "Beta", range: "13-30 Hz", color: "#0EA5E9" },
  { name: "Gamma", range: "30-45 Hz", color: "#06B6D4" },
];

export default function DigitalTwin() {
  const [mode, setMode] = useState<Mode>("eeg");
  const [recordings, setRecordings] = useState<any[]>([]);
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [streamData, setStreamData] = useState<any>(null);
  const [channelTypes, setChannelTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeWindow, setTimeWindow] = useState(10);
  const [startSec, setStartSec] = useState(0);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [simData, setSimData] = useState<any>(null);
  const [dipoleCenter, setDipoleCenter] = useState<{ x: number; y: number; z: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simCanvasRef = useRef<HTMLCanvasElement>(null);
  const [wsStreaming, setWsStreaming] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // Load dipole source estimation for selected recording
  useEffect(() => {
    if (!selectedRec) {
      setDipoleCenter(null);
      return;
    }
    api.get(`/api/modules/m18/source-localization?recording_id=${selectedRec.id}`)
      .then((res) => {
        if (res.data?.dipole_center) {
          setDipoleCenter(res.data.dipole_center);
        }
      })
      .catch(() => setDipoleCenter(null));
  }, [selectedRec]);
  useEffect(() => {
    if (!wsStreaming || !selectedRec) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname || "localhost";
    const wsUrl = `${protocol}//${host}:8000/ws/stream/${selectedRec.id}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.band_powers) {
          setStreamData((prev: any) => ({ ...prev, band_powers: payload.band_powers }));
        }
        const canvas = canvasRef.current;
        if (canvas && payload.data?.length) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const W = canvas.width, H = canvas.height;
            ctx.fillStyle = "#0a0e1a"; ctx.fillRect(0, 0, W, H);
            const channels = payload.channels || [];
            const nCh = channels.length, nS = payload.times.length;
            if (nCh > 0 && nS > 0) {
              const lh = H / nCh;
              const colors = ["#6D28FF", "#00D4FF", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4"];
              for (let c = 0; c < nCh; c++) {
                const d = payload.data[c]; if (!d?.length) continue;
                const yc = lh * (c + 0.5), amp = Math.max(...d.map(Math.abs)) || 1;
                ctx.fillStyle = "#94a3b8"; ctx.font = "10px monospace"; ctx.fillText(channels[c], 4, yc - lh / 2 + 12);
                ctx.strokeStyle = "#1e293b"; ctx.beginPath(); ctx.moveTo(0, lh * c); ctx.lineTo(W, lh * c); ctx.stroke();
                ctx.strokeStyle = colors[c % colors.length]; ctx.lineWidth = 1.2; ctx.beginPath();
                for (let i = 0; i < nS; i++) {
                  const x = (i / nS) * W, y = yc - (d[i] / amp) * (lh * 0.4);
                  i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.stroke();
              }
            }
          }
        }
      } catch (e) {
        console.error("WS message parse error:", e);
      }
    };

    ws.onerror = (e) => {
      console.warn("WebSocket stream error, fallback to REST:", e);
      setWsStreaming(false);
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [wsStreaming, selectedRec]);

  // Simulation state
  const [simModels, setSimModels] = useState<any[]>([]);
  const [selectedSimModel, setSelectedSimModel] = useState<string>("wilson_cowan");
  const [simParams, setSimParams] = useState<Record<string, number>>({});
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [simLastUpdate, setSimLastUpdate] = useState<string>("N/A");

  useEffect(() => {
    api.get("/api/recordings").then((r) => setRecordings(r.data || [])).catch(() => {});
    api.get("/api/modules/m33/digital-twin").then((r) => setSimData(r.data)).catch(() => {});
    api.get("/api/simulation/models").then((r) => {
      setSimModels(r.data?.models || []);
      if (r.data?.models?.length > 0) {
        const first = r.data.models[0];
        setSelectedSimModel(first.id);
        loadDefaultParams(first);
      }
    }).catch(() => {});
  }, []);

  function loadDefaultParams(model: any) {
    if (!model?.parameters) return;
    const defaults: Record<string, number> = {};
    Object.entries(model.parameters).forEach(([k, v]: any) => {
      defaults[k] = v.default;
    });
    setSimParams(defaults);
  }

  useEffect(() => {
    if (!selectedRec) { setStreamData(null); setChannelTypes([]); return; }
    api.get(`/api/modules/m23/multimodal/${selectedRec.id}`)
      .then((r) => setChannelTypes(r.data.modalities || []))
      .catch(() => setChannelTypes([]));
    const eeg = selectedRec.channel_names?.filter((_: string, i: number) =>
      selectedRec.channel_types?.[i]?.toLowerCase() === "eeg") || [];
    setSelectedChannels(eeg.slice(0, 4).length > 0 ? eeg.slice(0, 4) : (selectedRec.channel_names || []).slice(0, 4));
    setStartSec(0);
  }, [selectedRec]);

  useEffect(() => {
    if (!selectedRec || mode === "simulation") { setStreamData(null); return; }
    setLoading(true); setError(null);
    const ch = selectedChannels.length > 0 ? `&channels=${encodeURIComponent(selectedChannels.join(","))}` : "";
    api.get(`/api/modules/m45/stream/${selectedRec.id}?start_sec=${startSec}&duration_sec=${timeWindow}${ch}`)
      .then((r) => {
        setStreamData(r.data);
        const canvas = canvasRef.current;
        if (canvas && r.data.data?.length) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const W = canvas.width, H = canvas.height;
            ctx.fillStyle = "#0a0e1a"; ctx.fillRect(0, 0, W, H);
            const channels = r.data.state.channels;
            const nCh = channels.length, nS = r.data.times.length;
            if (nCh > 0 && nS > 0) {
              const lh = H / nCh, colors = ["#6D28FF", "#00D4FF", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4"];
              for (let c = 0; c < nCh; c++) {
                const d = r.data.data[c]; if (!d?.length) continue;
                const yc = lh * (c + 0.5), amp = Math.max(...d.map(Math.abs)) || 1;
                ctx.fillStyle = "#94a3b8"; ctx.font = "10px monospace"; ctx.fillText(channels[c], 4, yc - lh / 2 + 12);
                ctx.strokeStyle = "#1e293b"; ctx.beginPath(); ctx.moveTo(0, lh * c); ctx.lineTo(W, lh * c); ctx.stroke();
                ctx.strokeStyle = colors[c % colors.length]; ctx.lineWidth = 1; ctx.beginPath();
                for (let i = 0; i < nS; i++) {
                  const x = (i / nS) * W, y = yc - (d[i] / amp) * (lh * 0.4);
                  i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.stroke();
              }
              ctx.fillStyle = "#64748b"; ctx.font = "9px monospace";
              for (let i = 0; i <= 5; i++) {
                const t = r.data.state.start_sec + (i / 5) * r.data.state.duration_sec;
                ctx.fillText(`${t.toFixed(1)}s`, (i / 5) * W + 2, H - 4);
              }
            }
          }
        }
      })
      .catch((e) => { setError(`Signal load failed: ${e.response?.data?.detail ?? e.message}`); setStreamData(null); })
      .finally(() => setLoading(false));
  }, [selectedRec, mode, startSec, timeWindow, selectedChannels]);

  // Simulation canvas draw
  useEffect(() => {
    if (mode !== "simulation" || !simResult) return;
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const raf = requestAnimationFrame(() => drawSimCanvas(canvas, simResult));
    return () => cancelAnimationFrame(raf);
  }, [simResult, mode]);

  function drawSimCanvas(canvas: HTMLCanvasElement, r: any) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#0a0e1a"; ctx.fillRect(0, 0, W, H);

    const signals = r.signals || {};
    const chNames = Object.keys(signals);
    if (chNames.length === 0) return;

    const lh = H / Math.max(chNames.length, 1);
    const colors = ["#6D28FF", "#00D4FF", "#10B981", "#F59E0B", "#EC4899", "#06B6D4"];
    chNames.forEach((ch, c) => {
      const d = signals[ch];
      if (!Array.isArray(d) || d.length === 0) return;
      const yc = lh * (c + 0.5);
      const amp = Math.max(...d.map((v: number) => Math.abs(v))) || 1;
      ctx.fillStyle = "#94a3b8"; ctx.font = "10px monospace";
      ctx.fillText(ch, 4, yc - lh / 2 + 12);
      ctx.strokeStyle = "#1e293b"; ctx.beginPath(); ctx.moveTo(0, lh * c); ctx.lineTo(W, lh * c); ctx.stroke();
      ctx.strokeStyle = colors[c % colors.length]; ctx.lineWidth = 1.2; ctx.beginPath();
      d.forEach((v: number, i: number) => {
        const x = (i / d.length) * W;
        const y = yc - (v / amp) * (lh * 0.4);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
    });

    ctx.fillStyle = "#64748b"; ctx.font = "9px monospace";
    for (let i = 0; i <= 5; i++) {
      const t = (i / 5) * r.n_samples / (r.sampling_rate || 250);
      ctx.fillText(`${t.toFixed(1)}s`, (i / 5) * W + 2, H - 4);
    }
  }

  async function runSimulation() {
    setSimLoading(true); setSimError(null);
    try {
      const payload = {
        model: selectedSimModel,
        input_source: "synthetic",
        brain_regions: ["Cortex"],
        ...simParams
      };
      const res = await api.post("/api/simulation/run", payload);
      setSimResult(res.data);
      setSimLastUpdate(new Date().toLocaleString());
    } catch (e: any) {
      const status = e?.response?.status;
      setSimError(status === 422
        ? `Validation failed: ${e.response?.data?.detail || "Invalid parameters"}`
        : `Simulation failed: ${e.response?.data?.detail ?? e.message}`);
      setSimResult(null);
    } finally {
      setSimLoading(false);
    }
  }

  async function saveSimConfig() {
    try {
      const payload = {
        model: selectedSimModel,
        input_source: "synthetic",
        brain_regions: ["Cortex"],
        ...simParams
      };
      await api.put("/api/simulation/config", payload);
      setSimLastUpdate(new Date().toLocaleString());
    } catch (e: any) {
      setSimError(`Save failed: ${e.message}`);
    }
  }

  function resetSimParams() {
    const model = simModels.find(m => m.id === selectedSimModel);
    if (!model) return;
    loadDefaultParams(model);
    setSimResult(null);
    setSimError(null);
  }

  function onSimModelChange(modelId: string) {
    setSelectedSimModel(modelId);
    const model = simModels.find(m => m.id === modelId);
    if (model) loadDefaultParams(model);
    setSimResult(null);
    setSimError(null);
  }

  const hasEEG = channelTypes.includes("eeg");
  const hasECG = channelTypes.includes("ecg");
  const bands = simData?.bands || [];
  const params = simData?.parameters || {};
  const reqs = simData?.requirements || [];
  const currentSimModel = simModels.find(m => m.id === selectedSimModel);

  const toggleChannel = (ch: string) => setSelectedChannels((p) =>
    p.includes(ch) ? p.filter(c => c !== ch) : [...p, ch]
  );

  // === Simulation tab params validation ===
  function validateSimParams(): string[] {
    const issues: string[] = [];
    if (!currentSimModel) return ["No model selected"];
    Object.entries(currentSimModel.parameters || {}).forEach(([k, schema]: any) => {
      const val = simParams[k];
      if (val === undefined) { issues.push(`${k}: missing`); return; }
      if (schema.min !== undefined && val < schema.min) issues.push(`${k}: below min (${schema.min})`);
      if (schema.max !== undefined && val > schema.max) issues.push(`${k}: above max (${schema.max})`);
    });
    return issues;
  }
  const simValid = validateSimParams().length === 0;

  if (mode === "simulation") {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 text-white">
        <h1 className="text-2xl font-semibold mb-1">Digital Twin</h1>
        <p className="text-xs text-amber-600 mb-6">
          Simulation mode — synthetic neural activity (not real patient data). Research/education only.
        </p>

        <div className="flex gap-2 mb-4">
          <button onClick={() => setMode("eeg")} className="px-4 py-2 text-sm border rounded hover:bg-slate-800 text-slate-300">EEG</button>
          <button onClick={() => setMode("ecg")} className="px-4 py-2 text-sm border rounded hover:bg-slate-800 text-slate-300">ECG</button>
          <button className="px-4 py-2 text-sm bg-purple-600 text-white rounded">Simulation</button>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mb-4">
          <button onClick={saveSimConfig} disabled={!simValid}
            className="px-3 py-1.5 text-sm border rounded flex items-center gap-1.5 disabled:opacity-50 hover:bg-slate-800 text-slate-300">
            <Save size={14} /> Save Config
          </button>
          <button onClick={resetSimParams}
            className="px-3 py-1.5 text-sm border rounded flex items-center gap-1.5 hover:bg-slate-800 text-slate-300">
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={runSimulation} disabled={simLoading || !simValid}
            className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded flex items-center gap-1.5 disabled:opacity-50">
            {simLoading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            {simLoading ? "Running..." : "Run Simulation"}
          </button>
        </div>

        {simError && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5" />
            <div>{simError}</div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          {/* Input Source */}
          <div className="glass-card p-4 border border-slate-800 bg-slate-900/80">
            <h3 className="text-xs font-semibold mb-2 text-white font-semibold">Input Source</h3>
            <select disabled
              className="w-full border rounded px-2 py-1 text-sm bg-slate-950 text-slate-200"
              defaultValue="synthetic">
              <option value="synthetic">Synthetic (simulation only)</option>
              <option value="recording">Existing recording (TODO)</option>
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              Generates synthetic input — no real data required
            </p>
          </div>

          {/* Simulation Model */}
          <div className="glass-card p-4 border border-slate-800 bg-slate-900/80">
            <h3 className="text-xs font-semibold mb-2 text-white font-semibold">Simulation Model</h3>
            <select value={selectedSimModel} onChange={e => onSimModelChange(e.target.value)}
              className="input-glass text-xs">
              {simModels.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              {currentSimModel?.description || "Select a model"}
            </p>
          </div>

          {/* Brain Regions */}
          <div className="glass-card p-4 border border-slate-800 bg-slate-900/80">
            <h3 className="text-xs font-semibold mb-2 text-white font-semibold">Brain Regions</h3>
            <div className="flex flex-wrap gap-1">
              {(currentSimModel?.regions || []).map((r: string) => (
                <span key={r} className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-[10px]">
                  {r}
                </span>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Regions supported by the selected model
            </p>
          </div>
        </div>

        {/* Parameters */}
        <div className="glass-card p-5 border border-slate-800 bg-slate-900/80 mb-4">
          <h3 className="text-sm font-semibold mb-3">Model Parameters</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {currentSimModel && Object.entries(currentSimModel.parameters).map(([name, schema]: any) => (
              <div key={name}>
                <label className="text-[11px] font-semibold text-slate-300 block">
                  {name} {schema.unit && <span className="text-slate-400">({schema.unit})</span>}
                </label>
                <input
                  type="number"
                  value={simParams[name] ?? schema.default}
                  step={schema.default < 1 ? 0.01 : 1}
                  min={schema.min}
                  max={schema.max}
                  onChange={e => setSimParams({...simParams, [name]: parseFloat(e.target.value)})}
                  className="input-glass text-xs"
                />
                <p className="text-[9px] text-slate-400 mt-0.5">
                  Range: {schema.min ?? "—"} to {schema.max ?? "—"}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Validation status */}
        <div className={`border rounded-lg p-3 mb-4 ${simValid ? "bg-emerald-500/10 border-emerald-500/30" : "bg-amber-500/10 border-amber-500/30"}`}>
          <p className={`text-xs font-semibold ${simValid ? "text-emerald-300" : "text-amber-300"}`}>
            {simValid ? "✓ Configuration valid" : "⚠ Configuration has issues"}
          </p>
          {!simValid && (
            <ul className="text-xs text-amber-300 mt-1 ml-4 list-disc">
              {validateSimParams().map((iss, i) => <li key={i}>{iss}</li>)}
            </ul>
          )}
        </div>

        {/* Output */}
        <div className="glass-card p-5 border border-slate-800 bg-slate-900/80 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold">Simulation Output</h3>
            {simResult && (
              <div className="text-xs text-slate-500 flex gap-3">
                <span>Model: <b>{simResult.model_name}</b></span>
                <span>Samples: <b>{simResult.n_samples}</b></span>
                <span>Duration: <b>{simResult.execution_duration_sec}s</b></span>
              </div>
            )}
          </div>
          <div className="border border-gray-200 rounded bg-slate-900 overflow-hidden" style={{ minHeight: "320px" }}>
            {simLoading ? (
              <div className="h-80 flex items-center justify-center text-white text-sm gap-2">
                <Loader2 size={16} className="animate-spin" /> Running {currentSimModel?.name}...
              </div>
            ) : simError ? (
              <div className="h-80 flex flex-col items-center justify-center text-white p-6">
                <AlertCircle className="text-rose-400 mb-2" size={32} />
                <p className="text-sm font-semibold">Error</p>
                <p className="text-xs text-slate-300 text-center max-w-md mt-1">{simError}</p>
                <button onClick={runSimulation}
                  className="mt-3 px-3 py-1.5 text-xs bg-purple-600 text-white rounded">Retry</button>
              </div>
            ) : !simResult ? (
              <div className="h-80 flex flex-col items-center justify-center text-white p-6">
                <p className="text-sm font-semibold">No simulation output yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Configure parameters and click "Run Simulation" to generate output.
                </p>
              </div>
            ) : (
              <canvas ref={simCanvasRef} width={1000} height={320} className="w-full" />
            )}
          </div>
          {simResult && (
            <p className="text-[10px] text-amber-600 mt-1">{simResult.disclaimer}</p>
          )}
        </div>

        {/* Status */}
        <div className="border rounded-lg p-3 bg-slate-900/80 border border-slate-800 mb-4">
          <p className="text-xs text-white font-semibold">
            <strong>Status:</strong> {simResult ? "Simulation completed" : "Ready to run"} ·
            <strong className="ml-2">Last Update:</strong> {simLastUpdate}
          </p>
        </div>

        {/* Frequency Bands */}
        <div className="glass-card p-5 border border-slate-800 bg-slate-900/80 mb-4">
          <h3 className="text-sm font-semibold mb-2">EEG Frequency Bands (reference)</h3>
          <p className="text-[10px] text-slate-400 mb-2">
            Note: These are definitions, not measured values. Band power computation requires post-simulation analysis.
          </p>
          <div className="grid grid-cols-5 gap-2">
            {BANDS.map((b) => (
              <div key={b.name} className="border rounded p-2">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: b.color }}></div>
                  <span className="text-xs font-medium">{b.name}</span>
                </div>
                <div className="text-[10px] text-slate-500">{b.range}</div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 text-xs text-gray-400 border-t pt-3">
          Disclaimer: Research/education platform — not a medical device. This is a computational research simulation.
        </p>
      </div>
    );
  }

  // === EEG / ECG Mode ===
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 text-white">
      <h1 className="text-2xl font-semibold mb-1">Digital Twin</h1>
      <p className="text-xs text-gray-500 mb-6">Recording-specific signal visualization and analysis.</p>

      {error && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      <div className="flex gap-2 mb-4">
        <button onClick={() => setMode("eeg")}
          className={`px-4 py-2 text-sm rounded ${mode === "eeg" ? "bg-purple-600 text-white" : "border hover:bg-slate-800 text-slate-300"}`}>
          EEG
        </button>
        <button onClick={() => setMode("ecg")} disabled={!hasECG && !!selectedRec}
          className={`px-4 py-2 text-sm rounded ${mode === "ecg" ? "bg-purple-600 text-white" : "border hover:bg-slate-800 text-slate-300"} ${!hasECG && selectedRec ? "opacity-30 cursor-not-allowed" : ""}`}>
          ECG
        </button>
        <button onClick={() => setMode("simulation")}
          className={`px-4 py-2 text-sm rounded ${mode === "simulation" ? "bg-purple-600 text-white" : "border hover:bg-slate-800 text-slate-300"}`}>
          Simulation
        </button>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium">Recording:</label>
        <select value={selectedRec?.id ?? ""}
          onChange={(e) => { const rec = recordings.find((r) => r.id === Number(e.target.value)); setSelectedRec(rec || null); }}
          className="bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-1.5 text-xs">
          <option value="">Select…</option>
          {recordings.map((r) => <option key={r.id} value={r.id}>{r.filename}</option>)}
        </select>
      </div>

      {selectedRec && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4 text-xs">
          <div className="border rounded p-2"><div className="text-gray-500">Modality</div><div className="font-medium">{selectedRec.modality}</div></div>
          <div className="border rounded p-2"><div className="text-gray-500">Channels</div><div className="font-medium">{selectedRec.n_channels}</div></div>
          <div className="border rounded p-2"><div className="text-gray-500">Rate</div><div className="font-medium">{selectedRec.sample_rate} Hz</div></div>
          <div className="border rounded p-2"><div className="text-gray-500">Duration</div><div className="font-medium">{selectedRec.duration_sec?.toFixed(1)}s</div></div>
          <div className="border rounded p-2"><div className="text-gray-500">Types</div><div className="font-medium">{channelTypes.join(", ") || "—"}</div></div>
        </div>
      )}

      {selectedRec && selectedRec.channel_names && (
        <div className="mb-4">
          <div className="text-xs font-medium mb-1">Channels:</div>
          <div className="flex flex-wrap gap-2">
            {selectedRec.channel_names.slice(0, 16).map((ch: string, i: number) => {
              const type = selectedRec.channel_types?.[i] || "unknown";
              const isCorrect = mode === "eeg" ? type.toLowerCase() === "eeg" : type.toLowerCase() === "ecg";
              if (!isCorrect && type !== "unknown") return null;
              return (
                <label key={ch} className="flex items-center gap-1 text-xs border rounded px-2 py-1">
                  <input type="checkbox" checked={selectedChannels.includes(ch)} onChange={() => toggleChannel(ch)} />
                  {ch}
                  <span className="text-gray-400 text-[10px]">({type})</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {selectedRec && (
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => setWsStreaming(!wsStreaming)}
            className={`px-3 py-1 text-xs rounded-xl font-bold flex items-center gap-1.5 transition-all ${
              wsStreaming
                ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-950/50"
                : "border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${wsStreaming ? "bg-slate-950 animate-ping" : "bg-emerald-400"}`} />
            {wsStreaming ? "Live WebSocket Active (Streaming)" : "Start WebSocket Stream"}
          </button>
          <span className="text-xs font-medium ml-2">Window:</span>
          {[5, 10, 30].map((w) =>
            <button key={w} onClick={() => setTimeWindow(w)}
              className={`px-2 py-1 text-xs rounded border ${timeWindow === w ? "bg-purple-100 border-purple-400" : "border-gray-300"}`}>
              {w}s
            </button>
          )}
          <div className="ml-4 flex gap-2">
            <button onClick={() => setStartSec(Math.max(0, startSec - timeWindow))}
              className="px-2 py-1 text-xs border rounded">←</button>
            <button onClick={() => {
              if (streamData) {
                const m = streamData.info.total_duration_sec - timeWindow;
                setStartSec(Math.min(m, startSec + timeWindow));
              }
            }} className="px-2 py-1 text-xs border rounded">→</button>
          </div>
          {streamData && <span className="text-xs text-gray-500">
            {startSec.toFixed(1)}s - {(startSec + timeWindow).toFixed(1)}s / {streamData.info.total_duration_sec?.toFixed(1)}s
          </span>}
        </div>
      )}

      {loading ? <p className="text-sm text-gray-500">Loading…</p>
        : !selectedRec ? (
          <div className="border border-dashed rounded-lg p-8 text-center">
            <p className="text-sm font-medium">No recording selected</p>
            <p className="text-xs text-gray-500 mt-1">Select a recording to visualize signal data.</p>
          </div>
        ) : mode === "ecg" && !hasECG ? (
          <div className="border border-dashed rounded-lg p-8 text-center">
            <p className="text-sm font-medium">No ECG channels</p>
            <p className="text-xs text-gray-500 mt-1">Upload an EDF with ECG channels.</p>
          </div>
        ) : (
          <div>
            <canvas ref={canvasRef} width={1000} height={400} className="w-full border border-gray-200 rounded bg-slate-900" />
            {streamData && <div className="mt-3 text-xs text-gray-500">
              {streamData.state.n_channels} channels × {streamData.state.n_samples} samples
            </div>}
          </div>
        )}

      {mode === "eeg" && streamData && (
        <div className="mt-4 border rounded-lg p-4 bg-slate-900/80 text-white border border-slate-800">
          <h3 className="text-sm font-semibold mb-2">EEG Frequency Bands</h3>
          <div className="grid grid-cols-5 gap-2">
            {BANDS.map((b) => (
              <div key={b.name} className="border rounded p-2">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: b.color }}></div>
                  <span className="text-xs font-medium">{b.name}</span>
                </div>
                <div className="text-[10px] text-gray-500">{b.range}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3D Brain Topography Viewer */}
      {mode === "eeg" && (
        <div className="mt-6 border border-slate-800 rounded-xl p-4 bg-slate-950">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-white">3D Cortical Electrophysiology &amp; Electrode Montage</h3>
            <p className="text-xs text-slate-400">Interactive MNI152 10-20 Head Model with Spatial EEG Alpha-Band Mapping</p>
          </div>
          <Brain3DViewer
            bandPowers={streamData?.band_powers || {}}
            highlightChannels={selectedChannels}
            dipoleCenter={dipoleCenter}
            title="3D Scalp Projection"
          />
        </div>
      )}

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">
        Disclaimer: Research/education platform — not a medical device.
      </p>
    </div>
  );
}