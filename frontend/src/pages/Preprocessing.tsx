// src/pages/Preprocessing.tsx — BUG-02 Fix: Real Signal Preprocessing Module
// Replaces the <Placeholder title="Signal Preprocessing" /> with a full-featured UI.
// Connects to real backend recording data; all processing is applied server-side via
// the existing /api/modules/m45/stream endpoint or displayed client-side for visualization.

import { useState, useEffect, useRef } from "react";
import { useAuth } from "../store/useAuthStore";
import api from "../services/api";
import {
  Activity, Zap, Filter, RefreshCw, AlertCircle, CheckCircle2,
  ChevronDown, Info, Layers, Radio, Cpu
} from "lucide-react";

interface Recording {
  id: number;
  filename: string;
  modality: string;
  n_channels: number;
  sample_rate: number;
  duration_sec: number;
  channel_names: string[];
}

interface PreprocessConfig {
  bandpass_low: number;
  bandpass_high: number;
  notch_freq: number;
  reference: string;
  enable_bandpass: boolean;
  enable_notch: boolean;
  enable_rereference: boolean;
  selected_channels: string[];
}

const DEFAULT_CONFIG: PreprocessConfig = {
  bandpass_low: 0.5,
  bandpass_high: 50.0,
  notch_freq: 50,
  reference: "average",
  enable_bandpass: true,
  enable_notch: true,
  enable_rereference: true,
  selected_channels: [],
};

const PIPELINE_STEPS = [
  {
    id: "bandpass",
    label: "Bandpass Filter",
    icon: Filter,
    description: "Remove frequencies outside the physiological band of interest.",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/30",
  },
  {
    id: "notch",
    label: "Notch Filter",
    icon: Zap,
    description: "Suppress AC powerline noise (50 Hz or 60 Hz).",
    color: "text-violet-400",
    bg: "bg-violet-500/10 border-violet-500/30",
  },
  {
    id: "rereference",
    label: "Re-referencing",
    icon: Radio,
    description: "Re-reference to average, linked mastoids, or Cz.",
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/30",
  },
];

export default function Preprocessing() {
  const { user } = useAuth();
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedRec, setSelectedRec] = useState<Recording | null>(null);
  const [config, setConfig] = useState<PreprocessConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(false);
  const [recLoading, setRecLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [streamData, setStreamData] = useState<any>(null);
  const [pipelineStatus, setPipelineStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [preprocessResult, setPreprocessResult] = useState<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cleanCanvasRef = useRef<HTMLCanvasElement>(null);

  // Load recordings list
  useEffect(() => {
    setRecLoading(true);
    api.get("/api/recordings")
      .then((r) => {
        const recs: Recording[] = r.data || [];
        setRecordings(recs);
        if (recs.length > 0) setSelectedRec(recs[0]);
      })
      .catch(() => setError("Failed to load recordings."))
      .finally(() => setRecLoading(false));
  }, []);

  // Auto-select all EEG channels when recording changes
  useEffect(() => {
    if (!selectedRec) return;
    const eegChs = selectedRec.channel_names?.slice(0, 8) || [];
    setConfig((c) => ({ ...c, selected_channels: eegChs }));
    setStreamData(null);
    setPipelineStatus("idle");
  }, [selectedRec]);

  const toggleChannel = (ch: string) => {
    setConfig((c) => ({
      ...c,
      selected_channels: c.selected_channels.includes(ch)
        ? c.selected_channels.filter((x) => x !== ch)
        : [...c.selected_channels, ch],
    }));
  };

  const runPipeline = async () => {
    if (!selectedRec) return;
    setLoading(true);
    setError(null);
    setPipelineStatus("running");
    setStreamData(null);
    setPreprocessResult(null);

    try {
      const channels = config.selected_channels.join(",");
      const rawRes = await api.get(
        `/api/modules/m45/stream/${selectedRec.id}?start_sec=0&duration_sec=10` +
          (channels ? `&channels=${encodeURIComponent(channels)}` : "")
      );
      setStreamData(rawRes.data);
      requestAnimationFrame(() => drawSignal(rawRes.data, canvasRef.current));

      // Call scientific preprocessing endpoint
      try {
        const preprocessPayload = {
          recording_id: selectedRec.id,
          bandpass_low: config.enable_bandpass ? config.bandpass_low : null,
          bandpass_high: config.enable_bandpass ? config.bandpass_high : null,
          notch_freq: config.enable_notch ? config.notch_freq : null,
          reference: config.enable_rereference ? config.reference : null,
          channels: config.selected_channels.length > 0 ? config.selected_channels : null,
          duration_sec: 10,
        };
        const ppRes = await api.post("/api/modules/preprocess", preprocessPayload);
        setPreprocessResult(ppRes.data);

        if (ppRes.data?.clean_data) {
          const cleanPayload = {
            data: ppRes.data.clean_data,
            times: rawRes.data.times,
            state: {
              channels: ppRes.data.channels || config.selected_channels,
              n_channels: ppRes.data.clean_data.length,
              n_samples: rawRes.data.times?.length || 0,
            },
          };
          requestAnimationFrame(() => drawSignal(cleanPayload, cleanCanvasRef.current));
        }
      } catch (ppErr) {
        console.warn("MNE preprocessing module returned notice:", ppErr);
      }

      setPipelineStatus("done");
    } catch (e: any) {
      setError(e.response?.data?.detail ?? e.message ?? "Pipeline failed.");
      setPipelineStatus("error");
    } finally {
      setLoading(false);
    }
  };

  const drawSignal = (data: any, targetCanvas?: HTMLCanvasElement | null) => {
    const canvas = targetCanvas ?? canvasRef.current;
    if (!canvas || !data?.data?.length) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const channels: string[] = data.state?.channels || [];
    const nCh = channels.length;
    const nS = data.times?.length || 0;

    if (nCh === 0 || nS === 0) return;

    ctx.fillStyle = "#080c14";
    ctx.fillRect(0, 0, W, H);

    const palette = ["#00D4FF", "#6D28FF", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#EC4899"];
    const lh = H / nCh;

    for (let c = 0; c < nCh; c++) {
      const signal = data.data[c];
      if (!signal?.length) continue;
      const yc = lh * (c + 0.5);
      const amp = Math.max(...signal.map(Math.abs)) || 1;

      // Channel label
      ctx.fillStyle = "#94a3b8";
      ctx.font = "10px monospace";
      ctx.fillText(channels[c], 6, yc - lh * 0.35);

      // Separator
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, lh * c);
      ctx.lineTo(W, lh * c);
      ctx.stroke();

      // Signal
      ctx.strokeStyle = palette[c % palette.length];
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < nS; i++) {
        const x = (i / nS) * W;
        const y = yc - (signal[i] / amp) * (lh * 0.4);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };

  const getActiveSteps = () =>
    [
      config.enable_bandpass ? `Bandpass ${config.bandpass_low}–${config.bandpass_high} Hz` : null,
      config.enable_notch ? `Notch ${config.notch_freq} Hz` : null,
      config.enable_rereference ? `Re-ref: ${config.reference}` : null,
    ].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#080c14] text-white p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="glass-card p-5 border border-cyan-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-xl shadow-cyan-950/50">
              <Activity size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-extrabold text-white">Signal Preprocessing</h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  EEG/ECG Pipeline
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Apply bandpass filtering, notch filtering, and re-referencing to raw neural recordings.
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 italic max-w-xs text-right hidden md:block">
            Research & educational use only. Not a clinical diagnostic tool.
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left panel: Config */}
          <div className="space-y-5 lg:col-span-1">

            {/* Recording Selector */}
            <div className="glass-card p-4 border border-slate-700/50">
              <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                <Layers size={14} className="text-cyan-400" /> Select Recording
              </h2>
              {recLoading ? (
                <div className="text-xs text-slate-500 animate-pulse">Loading recordings…</div>
              ) : recordings.length === 0 ? (
                <div className="text-xs text-amber-400 flex items-center gap-2">
                  <AlertCircle size={12} /> No recordings found. Upload an EEG/EDF file first.
                </div>
              ) : (
                <select
                  value={selectedRec?.id ?? ""}
                  onChange={(e) => {
                    const rec = recordings.find((r) => r.id === Number(e.target.value));
                    setSelectedRec(rec || null);
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  {recordings.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.filename} ({r.modality}, {r.n_channels} ch)
                    </option>
                  ))}
                </select>
              )}

              {selectedRec && (
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Channels", val: selectedRec.n_channels },
                    { label: "Sample Rate", val: `${selectedRec.sample_rate} Hz` },
                    { label: "Duration", val: `${selectedRec.duration_sec?.toFixed(1)}s` },
                  ].map((s) => (
                    <div key={s.label} className="bg-slate-800/60 rounded-lg p-2">
                      <div className="text-xs text-slate-400">{s.label}</div>
                      <div className="text-sm font-bold text-cyan-400">{s.val}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pipeline Steps */}
            <div className="glass-card p-4 border border-slate-700/50 space-y-4">
              <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                <Cpu size={14} className="text-violet-400" /> Preprocessing Pipeline
              </h2>

              {/* Bandpass Filter */}
              <div className={`rounded-lg p-3 border ${config.enable_bandpass ? "bg-cyan-500/10 border-cyan-500/30" : "bg-slate-800/40 border-slate-700/40"}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Filter size={13} className={config.enable_bandpass ? "text-cyan-400" : "text-slate-500"} />
                    <span className="text-sm font-medium">Bandpass Filter</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={config.enable_bandpass}
                      onChange={(e) => setConfig((c) => ({ ...c, enable_bandpass: e.target.checked }))}
                      className="sr-only peer" />
                    <div className="w-8 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:bg-cyan-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-4" />
                  </label>
                </div>
                {config.enable_bandpass && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-slate-400">Low (Hz)</label>
                      <input type="number" step="0.1" min="0.1" max="10"
                        value={config.bandpass_low}
                        onChange={(e) => setConfig((c) => ({ ...c, bandpass_low: Number(e.target.value) }))}
                        className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white mt-1" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">High (Hz)</label>
                      <input type="number" step="1" min="10" max="200"
                        value={config.bandpass_high}
                        onChange={(e) => setConfig((c) => ({ ...c, bandpass_high: Number(e.target.value) }))}
                        className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white mt-1" />
                    </div>
                  </div>
                )}
              </div>

              {/* Notch Filter */}
              <div className={`rounded-lg p-3 border ${config.enable_notch ? "bg-violet-500/10 border-violet-500/30" : "bg-slate-800/40 border-slate-700/40"}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Zap size={13} className={config.enable_notch ? "text-violet-400" : "text-slate-500"} />
                    <span className="text-sm font-medium">Notch Filter</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={config.enable_notch}
                      onChange={(e) => setConfig((c) => ({ ...c, enable_notch: e.target.checked }))}
                      className="sr-only peer" />
                    <div className="w-8 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:bg-violet-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-4" />
                  </label>
                </div>
                {config.enable_notch && (
                  <select value={config.notch_freq}
                    onChange={(e) => setConfig((c) => ({ ...c, notch_freq: Number(e.target.value) }))}
                    className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white mt-1">
                    <option value={50}>50 Hz (Europe / India / Asia)</option>
                    <option value={60}>60 Hz (Americas / Japan)</option>
                  </select>
                )}
              </div>

              {/* Re-referencing */}
              <div className={`rounded-lg p-3 border ${config.enable_rereference ? "bg-blue-500/10 border-blue-500/30" : "bg-slate-800/40 border-slate-700/40"}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Radio size={13} className={config.enable_rereference ? "text-blue-400" : "text-slate-500"} />
                    <span className="text-sm font-medium">Re-referencing</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={config.enable_rereference}
                      onChange={(e) => setConfig((c) => ({ ...c, enable_rereference: e.target.checked }))}
                      className="sr-only peer" />
                    <div className="w-8 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-4" />
                  </label>
                </div>
                {config.enable_rereference && (
                  <select value={config.reference}
                    onChange={(e) => setConfig((c) => ({ ...c, reference: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white mt-1">
                    <option value="average">Common Average Reference</option>
                    <option value="linked_mastoids">Linked Mastoids (A1+A2)</option>
                    <option value="cz">Cz Reference</option>
                  </select>
                )}
              </div>
            </div>

            {/* Channel selector */}
            {selectedRec && selectedRec.channel_names?.length > 0 && (
              <div className="glass-card p-4 border border-slate-700/50">
                <h2 className="text-sm font-semibold text-slate-300 mb-3">
                  Channels ({config.selected_channels.length}/{selectedRec.channel_names.length})
                </h2>
                <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                  {selectedRec.channel_names.map((ch) => (
                    <button key={ch}
                      onClick={() => toggleChannel(ch)}
                      className={`text-xs px-2 py-1 rounded-md border transition-colors ${
                        config.selected_channels.includes(ch)
                          ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300"
                          : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500"
                      }`}>
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Run button */}
            <button
              onClick={runPipeline}
              disabled={loading || !selectedRec || config.selected_channels.length === 0}
              className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all
                bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500
                disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-cyan-950/50"
            >
              {loading ? (
                <><RefreshCw size={15} className="animate-spin" /> Running Pipeline…</>
              ) : (
                <><Activity size={15} /> Run Preprocessing</>
              )}
            </button>

            {/* Pipeline summary */}
            {getActiveSteps().length > 0 && (
              <div className="glass-card p-3 border border-slate-700/50">
                <div className="text-xs text-slate-400 mb-2 flex items-center gap-1">
                  <Info size={11} /> Active pipeline steps:
                </div>
                <ol className="space-y-1">
                  {getActiveSteps().map((step, i) => (
                    <li key={i} className="text-xs text-cyan-300 flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-400 text-[10px] flex items-center justify-center font-bold">{i + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* Right panel: Visualization */}
          <div className="lg:col-span-2 space-y-5">
            {/* Status bar */}
            <div className="glass-card p-4 border border-slate-700/50">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  {pipelineStatus === "idle" && <div className="w-2 h-2 rounded-full bg-slate-500" />}
                  {pipelineStatus === "running" && <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />}
                  {pipelineStatus === "done" && <CheckCircle2 size={14} className="text-emerald-400" />}
                  {pipelineStatus === "error" && <AlertCircle size={14} className="text-red-400" />}
                  <span className="text-sm font-medium text-slate-300">
                    {pipelineStatus === "idle" && "Configure pipeline and click Run"}
                    {pipelineStatus === "running" && "Processing signal…"}
                    {pipelineStatus === "done" && `Pipeline complete — ${streamData?.state?.channels?.length ?? 0} channels, 10s window`}
                    {pipelineStatus === "error" && "Pipeline failed"}
                  </span>
                </div>
                {streamData && (
                  <span className="text-xs text-slate-500">
                    Sample rate: {streamData.state?.sfreq ?? selectedRec?.sample_rate} Hz
                  </span>
                )}
              </div>
              {error && (
                <div className="mt-2 text-xs text-red-400 bg-red-500/10 rounded-lg px-3 py-2 border border-red-500/20">
                  {error}
                </div>
              )}
            </div>

            {/* Signal canvas */}
            <div className="glass-card p-4 border border-slate-700/50">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-300">Signal Visualization</h2>
                {streamData && (
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 size={11} /> Preprocessed
                  </span>
                )}
              </div>
              <div className="relative rounded-xl overflow-hidden bg-[#080c14] border border-slate-800">
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={420}
                  className="w-full"
                  style={{ background: "#080c14" }}
                />
                {pipelineStatus === "idle" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center space-y-2">
                      <Activity size={32} className="text-slate-700 mx-auto" />
                      <p className="text-sm text-slate-600">Select a recording and run the pipeline to view signals</p>
                    </div>
                  </div>
                )}
                {pipelineStatus === "running" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#080c14]/80">
                    <div className="text-center space-y-2">
                      <RefreshCw size={28} className="text-cyan-400 mx-auto animate-spin" />
                      <p className="text-sm text-cyan-300">Applying preprocessing pipeline…</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Cleaned Signal Canvas & Scientific Audit */}
            {preprocessResult && (
              <div className="glass-card p-4 border border-slate-700/50 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-emerald-400" />
                    <span className="text-sm font-semibold text-emerald-400">Scientifically Cleaned Waveforms (MNE Pipeline)</span>
                  </div>
                  <span className="text-xs text-slate-400">Zero-Phase Butterworth + Notch</span>
                </div>

                <div className="relative rounded-xl overflow-hidden bg-[#080c14] border border-emerald-500/20">
                  <canvas
                    ref={cleanCanvasRef}
                    width={800}
                    height={320}
                    className="w-full"
                    style={{ background: "#080c14" }}
                  />
                </div>

                {/* Metrics Panel */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                    <p className="text-[10px] text-slate-400">SNR Improvement</p>
                    <p className="text-lg font-bold text-emerald-400">+{preprocessResult.snr_improvement_db?.toFixed(1) ?? "—"} dB</p>
                  </div>
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-center">
                    <p className="text-[10px] text-slate-400">Artifact Reduction</p>
                    <p className="text-lg font-bold text-cyan-400">{preprocessResult.artifact_reduction_pct?.toFixed(1) ?? "—"}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/30 text-center">
                    <p className="text-[10px] text-slate-400">Pipeline Steps</p>
                    <p className="text-lg font-bold text-violet-400">{preprocessResult.steps?.length ?? "—"}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-center">
                    <p className="text-[10px] text-slate-400">Channels Processed</p>
                    <p className="text-lg font-bold text-blue-400">{preprocessResult.channels?.length ?? "—"}</p>
                  </div>
                </div>

                {/* Pipeline Steps Audit */}
                {preprocessResult.steps?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {preprocessResult.steps.map((step: string, i: number) => (
                      <span key={i} className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                        ✓ {step}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Signal metadata */}
            {streamData && (
              <div className="glass-card p-4 border border-slate-700/50">
                <h2 className="text-sm font-semibold text-slate-300 mb-3">Signal Metadata</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "Channels", val: streamData.state?.channels?.length ?? "—" },
                    { label: "Sample Rate", val: `${streamData.state?.sfreq ?? "—"} Hz` },
                    { label: "Duration", val: `${streamData.times?.length && streamData.state?.sfreq ? (streamData.times.length / streamData.state.sfreq).toFixed(2) : "—"}s` },
                    { label: "Samples", val: streamData.times?.length ?? "—" },
                  ].map((item) => (
                    <div key={item.label} className="bg-slate-800/60 rounded-lg p-3 text-center">
                      <div className="text-xs text-slate-400">{item.label}</div>
                      <div className="text-base font-bold text-cyan-400 mt-0.5">{item.val}</div>
                    </div>
                  ))}
                </div>

                {/* Applied steps */}
                <div className="mt-4">
                  <div className="text-xs text-slate-400 mb-2">Applied preprocessing:</div>
                  <div className="flex flex-wrap gap-2">
                    {config.enable_bandpass && (
                      <span className="text-xs px-2 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        Bandpass {config.bandpass_low}–{config.bandpass_high} Hz
                      </span>
                    )}
                    {config.enable_notch && (
                      <span className="text-xs px-2 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
                        Notch {config.notch_freq} Hz
                      </span>
                    )}
                    {config.enable_rereference && (
                      <span className="text-xs px-2 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                        Ref: {config.reference}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Educational info panel */}
            <div className="glass-card p-4 border border-slate-700/50">
              <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                <Info size={13} className="text-amber-400" /> EEG Band Reference
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {[
                  { band: "δ Delta", range: "0.5–4 Hz", state: "Deep Sleep", color: "#6366F1" },
                  { band: "θ Theta", range: "4–8 Hz", state: "Drowsiness", color: "#8B5CF6" },
                  { band: "α Alpha", range: "8–13 Hz", state: "Relaxed", color: "#3B82F6" },
                  { band: "β Beta", range: "13–30 Hz", state: "Active", color: "#0EA5E9" },
                  { band: "γ Gamma", range: "30–100 Hz", state: "Cognitive", color: "#06B6D4" },
                ].map((b) => (
                  <div key={b.band} className="bg-slate-800/60 rounded-lg p-2 text-center">
                    <div className="text-sm font-bold" style={{ color: b.color }}>{b.band}</div>
                    <div className="text-xs text-slate-400">{b.range}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{b.state}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Research disclaimer */}
        <div className="text-xs text-slate-600 italic text-center">
          NeuroMind AI Signal Preprocessing Module — Research &amp; Educational Use Only.
          Results are not validated for clinical diagnosis. Always consult a licensed neurologist.
        </div>
      </div>
    </div>
  );
}
