import { useState, useEffect, useRef } from "react";
import {
  Brain,
  Cpu,
  Play,
  Square,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Zap,
  BarChart3,
  Layers,
} from "lucide-react";
import api from "../services/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface Recording {
  id: number;
  filename: string;
  created_at?: string;
}

interface TrainResponse {
  job_id: number;
  status: string;
  message: string;
}

interface ModelMetric {
  name: string;
  accuracy?: number;
  f1?: number;
  [key: string]: unknown;
}

interface AutoMLResult {
  best_model: string;
  accuracy: number;
  f1: number;
  models_tested: ModelMetric[] | string[];
  feature_count: number;
}

interface Job {
  id: number;
  status: "queued" | "running" | "completed" | "failed" | string;
  result?: string;
  message?: string;
  progress?: number;
  created_at?: string;
  updated_at?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusColor: Record<string, string> = {
  queued: "text-yellow-400 border-yellow-400/40 bg-yellow-400/10",
  running: "text-cyan-400 border-cyan-400/40 bg-cyan-400/10",
  completed: "text-emerald-400 border-emerald-400/40 bg-emerald-400/10",
  failed: "text-red-400 border-red-400/40 bg-red-400/10",
};

const statusDot: Record<string, string> = {
  queued: "bg-yellow-400",
  running: "bg-cyan-400 animate-pulse",
  completed: "bg-emerald-400",
  failed: "bg-red-400",
};

function StatusBadge({ status }: { status: string }) {
  const color = statusColor[status] ?? "text-slate-400 border-slate-400/30 bg-slate-400/10";
  const dot = statusDot[status] ?? "bg-slate-400";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold uppercase tracking-widest ${color}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

function ProgressBar({ status, progress }: { status: string; progress?: number }) {
  const isRunning = status === "running";
  const isCompleted = status === "completed";
  const isFailed = status === "failed";

  const fill = isCompleted
    ? 100
    : isFailed
    ? 100
    : progress !== undefined
    ? progress
    : 0;

  const barColor = isCompleted
    ? "bg-emerald-500"
    : isFailed
    ? "bg-red-500"
    : "bg-cyan-500";

  return (
    <div className="w-full h-2 bg-slate-700/60 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${barColor} ${
          isRunning && !progress ? "animate-[indeterminate_1.5s_ease-in-out_infinite]" : ""
        }`}
        style={
          isRunning && !progress
            ? undefined
            : { width: `${fill}%` }
        }
      />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AutoML() {
  // Config state
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<number | "">("");
  const [segmentSec, setSegmentSec] = useState<number>(2);
  const [channelsInput, setChannelsInput] = useState<string>("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Job state
  const [jobId, setJobId] = useState<number | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [result, setResult] = useState<AutoMLResult | null>(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchingRecordings, setFetchingRecordings] = useState(true);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // ── Load recordings ──────────────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<Recording[]>("/api/recordings");
        setRecordings(res.data ?? []);
      } catch {
        setError("Failed to load recordings.");
      } finally {
        setFetchingRecordings(false);
      }
    })();
  }, []);

  // ── Close dropdown on outside click ─────────────────────────────────────

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── Polling ──────────────────────────────────────────────────────────────

  const startPolling = (jid: number) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get<Job[]>("/api/modules/m13/jobs");
        const found = (res.data ?? []).find((j) => j.id === jid);
        if (!found) return;
        setJob(found);
        if (found.status === "completed" || found.status === "failed") {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          if (found.status === "completed" && found.result) {
            try {
              const parsed: AutoMLResult = JSON.parse(found.result);
              setResult(parsed);
            } catch {
              setError("Could not parse AutoML result.");
            }
          }
        }
      } catch {
        // silent poll failure
      }
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // ── Start training ────────────────────────────────────────────────────────

  const handleTrain = async () => {
    if (!selectedRecording) {
      setError("Please select a recording.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const channels = channelsInput
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      const payload: { recording_id: number; segment_sec: number; channels?: string[] } = {
        recording_id: selectedRecording as number,
        segment_sec: segmentSec,
      };
      if (channels.length > 0) payload.channels = channels;

      const res = await api.post<TrainResponse>(
        "/api/modules/automl/train-background",
        payload
      );
      const { job_id } = res.data;
      setJobId(job_id);
      setJob({ id: job_id, status: "queued", message: res.data.message });
      setResult(null);
      startPolling(job_id);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Failed to start training.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Cancel job ────────────────────────────────────────────────────────────

  const handleCancel = async () => {
    if (!jobId) return;
    try {
      await api.post(`/api/modules/m13/jobs/${jobId}/cancel`);
      if (pollRef.current) clearInterval(pollRef.current);
      setJob((prev) => (prev ? { ...prev, status: "failed", message: "Cancelled by user." } : prev));
    } catch {
      setError("Failed to cancel job.");
    }
  };

  // ── Reset ─────────────────────────────────────────────────────────────────

  const handleReset = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setJobId(null);
    setJob(null);
    setResult(null);
    setError(null);
    setLoading(false);
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const isActive = job?.status === "queued" || job?.status === "running";
  const selectedRec = recordings.find((r) => r.id === selectedRecording);

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-slate-100 px-4 py-10 md:px-10">
      {/* ── Header ── */}
      <div className="mb-10 flex items-start gap-4">
        <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 shadow-lg shadow-cyan-500/5">
          <Brain className="w-8 h-8 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            AutoML Background Training
          </h1>
          <p className="text-slate-400 mt-1 text-sm">
            Automated machine learning for EEG/ECG signal classification
          </p>
        </div>
      </div>

      {/* ── Global error ── */}
      {error && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-400 hover:text-red-200 transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* ═══════════════════════════════════════════════════════════════
            LEFT COLUMN — Configuration
        ════════════════════════════════════════════════════════════════ */}
        <div className="xl:col-span-2 space-y-5">
          {/* Config card */}
          <div className="rounded-2xl bg-slate-800/60 border border-slate-700/50 backdrop-blur-sm shadow-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <h2 className="text-base font-semibold text-slate-200">Configuration</h2>
            </div>

            {/* Recording dropdown */}
            <div className="mb-5">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-widest mb-2">
                Recording
              </label>
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen((v) => !v)}
                  disabled={fetchingRecordings || !!job}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-700/60 text-sm text-slate-200 hover:border-cyan-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className={selectedRec ? "text-slate-100" : "text-slate-500"}>
                    {fetchingRecordings
                      ? "Loading recordings…"
                      : selectedRec
                      ? selectedRec.filename
                      : "Select a recording"}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      dropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {dropdownOpen && (
                  <div className="absolute z-20 mt-2 w-full max-h-60 overflow-y-auto rounded-xl bg-slate-900 border border-slate-700/70 shadow-2xl">
                    {recordings.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-slate-500">
                        No recordings found
                      </div>
                    ) : (
                      recordings.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            setSelectedRecording(r.id);
                            setDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-sm hover:bg-cyan-500/10 hover:text-cyan-300 transition-colors ${
                            selectedRecording === r.id
                              ? "text-cyan-400 bg-cyan-500/10"
                              : "text-slate-300"
                          }`}
                        >
                          <span className="font-medium">{r.filename}</span>
                          <span className="text-slate-500 ml-2 text-xs">#{r.id}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Segment slider */}
            <div className="mb-5">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-widest mb-2">
                Segment Duration —{" "}
                <span className="text-cyan-400 font-bold">{segmentSec}s</span>
              </label>
              <input
                type="range"
                min={0.5}
                max={10}
                step={0.5}
                value={segmentSec}
                disabled={!!job}
                onChange={(e) => setSegmentSec(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none bg-slate-700 cursor-pointer accent-cyan-400 disabled:opacity-50"
              />
              <div className="flex justify-between text-xs text-slate-600 mt-1">
                <span>0.5s</span>
                <span>10s</span>
              </div>
            </div>

            {/* Channels */}
            <div className="mb-6">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-widest mb-2">
                Channels{" "}
                <span className="text-slate-600 normal-case tracking-normal font-normal">
                  (optional, comma-separated)
                </span>
              </label>
              <input
                type="text"
                value={channelsInput}
                disabled={!!job}
                onChange={(e) => setChannelsInput(e.target.value)}
                placeholder="e.g. Fp1, Fp2, Cz"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-700/60 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
              />
            </div>

            {/* Action buttons */}
            {!job ? (
              <button
                onClick={handleTrain}
                disabled={loading || !selectedRecording}
                className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 text-slate-900 font-semibold text-sm transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-slate-900/40 border-t-slate-900 rounded-full animate-spin" />
                    Starting…
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start Training
                  </>
                )}
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={handleCancel}
                  disabled={!isActive}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Square className="w-4 h-4" />
                  Cancel
                </button>
                <button
                  onClick={handleReset}
                  disabled={isActive}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-700/60 hover:bg-slate-700 border border-slate-600/50 text-slate-300 font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Zap className="w-4 h-4" />
                  New Run
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            RIGHT COLUMN — Status + Results
        ════════════════════════════════════════════════════════════════ */}
        <div className="xl:col-span-3 space-y-5">
          {/* ── Job status card ── */}
          {job && (
            <div className="rounded-2xl bg-slate-800/60 border border-slate-700/50 backdrop-blur-sm shadow-xl p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-400" />
                  <h2 className="text-base font-semibold text-slate-200">Job Status</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">ID</span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 border border-slate-700/60 text-xs text-slate-300 font-mono">
                    #{job.id}
                  </span>
                </div>
              </div>

              {/* Status badge + progress */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <StatusBadge status={job.status} />
                  {job.progress !== undefined && (
                    <span className="text-xs text-slate-500">{job.progress}%</span>
                  )}
                </div>
                <ProgressBar status={job.status} progress={job.progress} />
                {job.message && (
                  <p className="text-sm text-slate-400 leading-relaxed">{job.message}</p>
                )}
              </div>
            </div>
          )}

          {/* ── Empty state ── */}
          {!job && (
            <div className="rounded-2xl bg-slate-800/30 border border-slate-700/30 p-12 flex flex-col items-center justify-center text-center gap-3">
              <div className="p-4 rounded-2xl bg-slate-700/30">
                <Brain className="w-10 h-10 text-slate-600" />
              </div>
              <p className="text-slate-500 text-sm">
                Configure a recording and start training to see results here.
              </p>
            </div>
          )}

          {/* ── Results panel ── */}
          {result && job?.status === "completed" && (
            <div className="rounded-2xl bg-slate-800/60 border border-emerald-500/20 backdrop-blur-sm shadow-xl overflow-hidden">
              {/* Header */}
              <div className="px-6 pt-6 pb-4 border-b border-slate-700/40">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h2 className="text-base font-semibold text-slate-200">AutoML Results</h2>
                </div>
                <p className="text-xs text-slate-500">Training completed successfully</p>
              </div>

              <div className="p-6 space-y-6">
                {/* Best model highlight */}
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-5 flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20">
                    <TrendingUp className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs text-emerald-400/70 uppercase tracking-widest font-medium mb-0.5">
                      Best Model
                    </p>
                    <p className="text-2xl font-bold text-emerald-300">{result.best_model}</p>
                  </div>
                </div>

                {/* Metrics grid */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    {
                      label: "Accuracy",
                      value: `${(result.accuracy * (result.accuracy <= 1 ? 100 : 1)).toFixed(2)}%`,
                      icon: <BarChart3 className="w-4 h-4 text-cyan-400" />,
                      color: "text-cyan-300",
                    },
                    {
                      label: "F1 Score",
                      value: `${(result.f1 * (result.f1 <= 1 ? 100 : 1)).toFixed(2)}%`,
                      icon: <TrendingUp className="w-4 h-4 text-violet-400" />,
                      color: "text-violet-300",
                    },
                    {
                      label: "Features",
                      value: result.feature_count,
                      icon: <Layers className="w-4 h-4 text-amber-400" />,
                      color: "text-amber-300",
                    },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl bg-slate-900/50 border border-slate-700/40 p-4 flex flex-col gap-1"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        {m.icon}
                        <span className="text-xs text-slate-500 uppercase tracking-widest">
                          {m.label}
                        </span>
                      </div>
                      <span className={`text-xl font-bold ${m.color}`}>{m.value}</span>
                    </div>
                  ))}
                </div>

                {/* Models tested */}
                {result.models_tested && result.models_tested.length > 0 && (
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-widest font-medium mb-3">
                      Models Tested ({result.models_tested.length})
                    </p>
                    <div className="space-y-2">
                      {result.models_tested.map((m, i) => {
                        if (typeof m === "string") {
                          return (
                            <div
                              key={i}
                              className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900/50 border border-slate-700/40"
                            >
                              <Cpu className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-sm text-slate-300">{m}</span>
                              {m === result.best_model && (
                                <span className="ml-auto text-xs text-emerald-400 font-semibold">
                                  ★ Best
                                </span>
                              )}
                            </div>
                          );
                        }
                        const model = m as ModelMetric;
                        const acc =
                          model.accuracy !== undefined
                            ? `${(model.accuracy * (model.accuracy <= 1 ? 100 : 1)).toFixed(1)}%`
                            : null;
                        const f1 =
                          model.f1 !== undefined
                            ? `${(model.f1 * (model.f1 <= 1 ? 100 : 1)).toFixed(1)}%`
                            : null;
                        return (
                          <div
                            key={i}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-colors ${
                              model.name === result.best_model
                                ? "bg-emerald-500/5 border-emerald-500/20"
                                : "bg-slate-900/50 border-slate-700/40"
                            }`}
                          >
                            <Cpu
                              className={`w-3.5 h-3.5 ${
                                model.name === result.best_model
                                  ? "text-emerald-400"
                                  : "text-slate-500"
                              }`}
                            />
                            <span
                              className={`text-sm font-medium ${
                                model.name === result.best_model
                                  ? "text-emerald-300"
                                  : "text-slate-300"
                              }`}
                            >
                              {model.name}
                            </span>
                            <div className="ml-auto flex items-center gap-3 text-xs text-slate-500">
                              {acc && <span>Acc {acc}</span>}
                              {f1 && <span>F1 {f1}</span>}
                              {model.name === result.best_model && (
                                <span className="text-emerald-400 font-semibold">★ Best</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Disclaimer ── */}
      <div className="mt-10 flex items-start gap-2 px-4 py-3 rounded-xl bg-slate-800/40 border border-slate-700/30 text-xs text-slate-500">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-slate-600" />
        AutoML training results are for research/experimental purposes only and do not constitute
        clinical diagnosis.
      </div>

      {/* Indeterminate progress bar keyframe (injected globally if not in Tailwind config) */}
      <style>{`
        @keyframes indeterminate {
          0% { transform: translateX(-100%); width: 40%; }
          50% { transform: translateX(60%); width: 60%; }
          100% { transform: translateX(200%); width: 40%; }
        }
      `}</style>
    </div>
  );
}
