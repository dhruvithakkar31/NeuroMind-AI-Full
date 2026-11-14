import { useState, useEffect, useRef } from "react";
import api from "../services/api";

type Recording = {
  id: number;
  filename: string;
  modality: string;
  n_channels: number;
  sample_rate: number;
  duration_sec: number;
  file_size_mb: number;
  created_at: string | null;
};

type Job = {
  id: number;
  type: string;
  status: string;
  progress: number;
  message: string;
  created_at: string | null;
};

type AnalysisOption = {
  id: string;
  name: string;
  description: string;
  endpoint: string;
  icon: string;
};

const ANALYSIS_OPTIONS: AnalysisOption[] = [
  { id: "orchestrate", name: "Full Pipeline", description: "Complete EEG analysis orchestration", endpoint: "/api/modules/m30/orchestrate", icon: "🔄" },
  { id: "topomap", name: "Brain Map", description: "Topographic spatial visualization", endpoint: "/api/modules/m01/topomap", icon: "🧠" },
  { id: "frequency", name: "Frequency Analysis", description: "PSD and band power analysis", endpoint: "/api/modules/m03/frequency", icon: "📊" },
  { id: "anomaly", name: "Anomaly Detection", description: "IsolationForest-based anomaly detection", endpoint: "/api/modules/m05/anomaly", icon: "⚠️" },
  { id: "automl", name: "AutoML", description: "Automated model comparison (SVM/LDA/RF)", endpoint: "/api/modules/m07/automl", icon: "🤖" },
  { id: "report", name: "Report Generation", description: "PDF report with alpha power analysis", endpoint: "/api/modules/m10/report", icon: "📄" },
];

const PIPELINE_STAGES = ["Recording", "Validation", "Preprocessing", "Analysis", "Evaluation", "Results"];

export default function Orchestration() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedRec, setSelectedRec] = useState<Recording | null>(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState<string>("orchestrate");
  const [running, setRunning] = useState(false);
  const [currentJob, setCurrentJob] = useState<Job | null>(null);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    api.get("/api/recordings")
      .then((r) => setRecordings(r.data || []))
      .catch((e) => setError(`Failed to load recordings: ${e.message ?? e}`))
      .finally(() => setLoading(false));
    loadRecentJobs();
  }, []);

  const loadRecentJobs = () => {
    api.get("/api/modules/m13/jobs")
      .then((r) => setRecentJobs(r.data.jobs || []))
      .catch(() => {});
  };

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const pollJob = (jobId: number) => {
    if (pollRef.current) clearInterval(pollRef.current);
    const poll = async () => {
      try {
        const r = await api.get(`/api/modules/m13/jobs`);
        const jobs = r.data.jobs || [];
        const job = jobs.find((j: Job) => j.id === jobId);
        if (job) {
          setCurrentJob(job);
          if (["completed", "failed", "cancelled"].includes(job.status)) {
            if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
            loadRecentJobs();
          }
        }
      } catch (e) { /* ignore */ }
    };
    poll();
    pollRef.current = window.setInterval(poll, 2000);
  };

 const handleRun = async () => {
    if (!selectedRec) { setError("Select a recording first"); return; }
    const analysis = ANALYSIS_OPTIONS.find(a => a.id === selectedAnalysis);
    if (!analysis) return;
    setRunning(true);
    setError(null);
    try {
      const r = await api.post(analysis.endpoint, { recording_id: selectedRec.id });
      const jobId = r.data.job_id || r.data.id;
      if (jobId) {
        // Job-based analysis (Full Pipeline, AutoML, Report) — poll for progress
        setCurrentJob({ id: jobId, type: analysis.name, status: "queued", progress: 0, message: "Job queued...", created_at: new Date().toISOString() });
        pollJob(jobId);
      } else {
        // Synchronous analysis (Brain Map, Frequency, Anomaly) — results returned immediately
        const resultSummary = r.data.fig ? "Topomap generated successfully" :
                              r.data.bands ? "Frequency analysis complete" :
                              r.data.n_anomalies !== undefined ? `Found ${r.data.n_anomalies} anomalies` :
                              r.data.pdf_path ? "Report generated" :
                              "Analysis complete";
        setCurrentJob({ 
          id: Date.now(),
          type: analysis.name, 
          status: "completed", 
          progress: 100, 
          message: resultSummary, 
          created_at: new Date().toISOString() 
        });
        loadRecentJobs();
      }
    } catch (e: any) {
      const detail = e.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : JSON.stringify(detail);
      setError(`Analysis failed: ${msg ?? e.message}`);
    } finally {
      setRunning(false);
    }
  };

  const handleCancel = async () => {
    if (!currentJob) return;
    try {
      await api.post(`/api/modules/m_ssl/train/cancel/${currentJob.id}`);
    } catch (e) { /* ignore */ }
  };

  const handleRetry = () => {
    setCurrentJob(null);
    handleRun();
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "queued": return "bg-yellow-100 text-yellow-700";
      case "running": return "bg-blue-100 text-blue-700";
      case "completed": return "bg-green-100 text-green-700";
      case "failed": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const getStageStatus = (stageIdx: number): string => {
    if (!currentJob) return "pending";
    if (currentJob.status === "queued") return stageIdx <= 1 ? "active" : "pending";
    if (currentJob.status === "running") {
      const progress = currentJob.progress || 0;
      const stageProgress = (stageIdx + 1) / PIPELINE_STAGES.length * 100;
      return progress >= stageProgress ? "completed" : progress >= stageProgress - 20 ? "active" : "pending";
    }
    if (currentJob.status === "completed") return "completed";
    if (currentJob.status === "failed") return stageIdx === PIPELINE_STAGES.length - 1 ? "failed" : "pending";
    return "pending";
  };

  if (loading) return <div className="p-6"><p className="text-sm text-gray-500">Loading recordings…</p></div>;

  if (recordings.length === 0) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-4">Orchestration</h1>
        <div className="border border-dashed rounded-lg p-8 text-center">
          <p className="text-sm font-medium">No recordings available</p>
          <p className="text-xs text-gray-500 mt-1">Upload an EEG recording to start analysis.</p>
          <a href="/upload" className="mt-3 inline-block text-xs text-blue-600 underline">Go to Upload</a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-1">EEG Analysis Orchestration</h1>
        <p className="text-xs text-gray-500">Select a recording, configure analysis, and track execution in real time.</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
          {error}<button onClick={() => setError(null)} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Recording + Config */}
        <div className="space-y-4">
          {/* Recording Selection */}
          <section className="border rounded-lg p-4 bg-white">
            <h2 className="text-sm font-semibold mb-3 text-gray-700">1. Recording</h2>
            <select
              value={selectedRec?.id ?? ""}
              onChange={(e) => {
                const rec = recordings.find(r => r.id === Number(e.target.value));
                setSelectedRec(rec || null);
              }}
              className="border rounded px-2 py-2 text-sm w-full mb-3"
            >
              <option value="">Select a recording…</option>
              {recordings.map((r) => (
                <option key={r.id} value={r.id}>{r.filename}</option>
              ))}
            </select>
            {selectedRec && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="border rounded p-2"><div className="text-gray-500">Modality</div><div className="font-medium">{selectedRec.modality}</div></div>
                <div className="border rounded p-2"><div className="text-gray-500">Channels</div><div className="font-medium">{selectedRec.n_channels}</div></div>
                <div className="border rounded p-2"><div className="text-gray-500">Sample Rate</div><div className="font-medium">{selectedRec.sample_rate} Hz</div></div>
                <div className="border rounded p-2"><div className="text-gray-500">Duration</div><div className="font-medium">{selectedRec.duration_sec?.toFixed(1)}s</div></div>
              </div>
            )}
          </section>

          {/* Analysis Configuration */}
          <section className="border rounded-lg p-4 bg-white">
            <h2 className="text-sm font-semibold mb-3 text-gray-700">2. Analysis Type</h2>
            <div className="grid grid-cols-2 gap-2">
              {ANALYSIS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSelectedAnalysis(opt.id)}
                  className={`border-2 rounded p-3 text-left ${selectedAnalysis === opt.id ? "border-purple-500 bg-purple-50" : "border-gray-200 hover:border-gray-300"}`}
                >
                  <div className="text-sm font-medium">{opt.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{opt.description}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Run Button */}
          <button
            onClick={handleRun}
            disabled={!selectedRec || running}
            className="w-full px-4 py-3 bg-purple-600 text-white text-sm font-medium rounded-lg disabled:opacity-40 hover:bg-purple-700 transition-colors"
          >
            {running ? "Starting…" : "Run Analysis"}
          </button>
        </div>

        {/* Right: Pipeline + Job Status */}
        <div className="space-y-4">
          {/* Visual Pipeline */}
          <section className="border rounded-lg p-4 bg-white">
            <h2 className="text-sm font-semibold mb-3 text-gray-700">Pipeline</h2>
            <div className="space-y-2">
              {PIPELINE_STAGES.map((stage, idx) => {
                const status = getStageStatus(idx);
                return (
                  <div key={stage} className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                      status === "completed" ? "bg-green-500 text-white" :
                      status === "active" ? "bg-blue-500 text-white animate-pulse" :
                      status === "failed" ? "bg-red-500 text-white" :
                      "bg-gray-200 text-gray-400"
                    }`}>
                      {status === "completed" ? "✓" : idx + 1}
                    </div>
                    <span className={`text-sm ${status === "pending" ? "text-gray-400" : "text-gray-700"}`}>{stage}</span>
                    {idx < PIPELINE_STAGES.length - 1 && <div className="flex-1 h-px bg-gray-200" />}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Current Job */}
          {currentJob && (
            <section className="border rounded-lg p-4 bg-white">
              <h2 className="text-sm font-semibold mb-3 text-gray-700">Current Job</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Job ID</span><span className="font-medium">{currentJob.id}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Type</span><span>{currentJob.type}</span></div>
                <div className="flex justify-between items-center"><span className="text-gray-500">Status</span><span className={`px-2 py-0.5 text-xs rounded ${statusColor(currentJob.status)}`}>{currentJob.status}</span></div>
                {currentJob.progress > 0 && (
                  <div>
                    <div className="w-full bg-gray-200 rounded h-2 mt-1"><div className="bg-purple-600 h-2 rounded transition-all" style={{ width: `${currentJob.progress}%` }} /></div>
                    <div className="text-xs text-gray-500 mt-1">{currentJob.progress}% — {currentJob.message}</div>
                  </div>
                )}
                {currentJob.created_at && <div className="text-xs text-gray-400">Started: {new Date(currentJob.created_at).toLocaleString()}</div>}
                <div className="flex gap-2 pt-2">
                  {currentJob.status === "running" && <button onClick={handleCancel} className="px-2 py-1 text-xs bg-red-600 text-white rounded">Cancel</button>}
                  {currentJob.status === "failed" && <button onClick={handleRetry} className="px-2 py-1 text-xs bg-blue-600 text-white rounded">Retry</button>}
                  <a href="/jobs" className="px-2 py-1 text-xs border rounded">Job Center</a>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Recent Jobs */}
      <section className="mt-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-sm font-semibold text-gray-700">Recent Jobs</h2>
          <button onClick={loadRecentJobs} className="text-xs text-blue-600 underline">Refresh</button>
        </div>
        {recentJobs.length === 0 ? (
          <div className="border border-dashed rounded-lg p-6 text-center">
            <p className="text-sm text-gray-500">No jobs yet. Run an analysis to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm border">
            <thead>
              <tr className="bg-gray-100">
               < th className="p-2 text-left">Job ID</th>
               <th className="p-2 text-left">Type</th>
               <th className="p-2 text-left">Status</th>
               <th className="p-2 text-left">Progress</th>
               <th className="p-2 text-left">Created</th>
               <th className="p-2 text-left">Duration</th>
              </tr>
            </thead>
            <tbody>
            {recentJobs.slice(0, 10).map((j) => (
                <tr key={j.id} className="border-b hover:bg-gray-50">
                  <td className="p-2 font-medium">
                    <a href="/jobs" className="text-purple-600 hover:underline" onClick={(e) => { e.stopPropagation(); setCurrentJob(j); }}>{j.id}</a>
                  </td>
                  <td className="p-2 text-xs">{j.type}</td>
                  <td className="p-2"><span className={`px-2 py-0.5 text-xs rounded ${statusColor(j.status)}`}>{j.status}</span></td>
                  <td className="p-2 text-xs">{j.progress?.toFixed(0)}%</td>
                  <td className="p-2 text-xs text-gray-500">{j.created_at ? new Date(j.created_at).toLocaleString() : "—"}</td>
                  <td className="p-2 text-xs text-gray-500">
                    {j.status === "completed" ? "Done" : j.status === "failed" ? "Failed" : j.status === "running" ? "Running" : "Queued"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">
        Disclaimer: Research/education platform — not a medical device. Analysis results do not constitute clinical findings.
      </p>
    </div>
  );
}