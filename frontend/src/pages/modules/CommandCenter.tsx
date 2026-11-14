import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Activity, Users, Brain, Beaker, CheckCircle2, Shield, Plus, X } from 'lucide-react';

function Card({ title, icon, children, onRefresh, loading }: any) {
  return (
    <div className="glass-card p-5 border border-slate-800 bg-slate-900/80 mb-4 shadow-xl">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="text-base text-cyan-400">{icon}</span>
          <h3 className="text-sm font-bold text-white">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {loading && <span className="text-[11px] text-slate-400 animate-pulse">Syncing…</span>}
          {onRefresh && (
            <button onClick={onRefresh} className="text-xs text-cyan-400 hover:text-cyan-300 font-medium">
              ↻ Refresh
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value, color }: any) {
  return (
    <div className="rounded-xl bg-slate-950 p-3 border border-slate-800/80">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${color || 'text-white'}`}>{value}</p>
    </div>
  );
}

function EmptyHint({ msg, action }: any) {
  return (
    <div className="text-center py-6">
      <p className="text-xs text-slate-400">{msg}</p>
      {action}
    </div>
  );
}

export default function CommandCenter() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateStudy, setShowCreateStudy] = useState(false);
  const [studyForm, setStudyForm] = useState({ title: "", protocol_id: "PROTO-001", description: "", principal_investigator: "", enrollment_target: 0 });
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    api.get("/api/modules/m15/command-center")
      .then((r) => setData(r.data))
      .catch((e) => {
        const d = e.response?.data?.detail;
        setError(typeof d === "string" ? d : `Failed: ${e.message}`);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreateStudy = async () => {
    if (!studyForm.title.trim()) { setError("Study title required"); return; }
    setCreating(true);
    try {
      await api.post("/api/modules/m44/studies", studyForm);
      setShowCreateStudy(false);
      setStudyForm({ title: "", protocol_id: "PROTO-001", description: "", principal_investigator: "", enrollment_target: 0 });
      loadData();
    } catch (e: any) {
      setError(`Create failed: ${e.response?.data?.detail ?? e.message}`);
    } finally {
      setCreating(false);
    }
  };

  const s = data?.system_stats || {};
  const pi = data?.participant_intelligence || {};
  const ea = data?.eeg_session_analytics || {};
  const em = data?.experiment_model_tracking || {};
  const dq = data?.data_quality_integrity || {};
  const ra = data?.recent_activity || {};

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 border border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Activity size={24} className="text-cyan-400" />
            NeuroScience Research Command Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time live multi-study dashboard consolidating participants, experiments, telemetry, and data integrity.
          </p>
        </div>
        <button onClick={loadData} className="btn-ghost text-xs py-2 px-4 self-start sm:self-auto">
          ↻ Refresh Metrics
        </button>
      </div>

      {error && (
        <div className="glass-card p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          ["Recordings", s.recordings ?? 0, "text-white"],
          ["Experiments", s.experiments ?? 0, "text-purple-400"],
          ["Running Jobs", s.running_jobs ?? 0, "text-cyan-400"],
          ["Completed Jobs", s.completed_jobs ?? 0, "text-emerald-400"],
          ["Failed Jobs", s.failed_jobs ?? 0, "text-rose-400"],
        ].map(([l, v, c]: any) => (
          <div key={l} className="glass-card p-4 border border-slate-800 bg-slate-900/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{l}</div>
            <div className={`text-2xl font-extrabold mt-1 ${c}`}>{v}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Participant Intelligence */}
        <Card title="Participant Intelligence" icon="👥" onRefresh={loadData} loading={loading}>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Stat label="Total Subjects" value={pi.total ?? 0} />
            <Stat label="Active Studies" value={s.studies_active || 0} color="text-purple-400" />
          </div>
          {pi.items?.length > 0 ? (
            <div className="max-h-40 overflow-auto space-y-1">
              {pi.items.slice(0, 5).map((p: any, i: number) => (
                <div key={i} className="flex justify-between text-xs py-2 border-b border-slate-800/80">
                  <span className="font-mono text-cyan-300">{p.pseudonym}</span>
                  <span className="text-slate-400">{p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyHint msg="No participants registered yet." action={<Link to="/experiments" className="text-xs text-cyan-400 hover:underline mt-2 inline-block">+ Add Participant</Link>} />
          )}
        </Card>

        {/* 2. EEG Session Analytics */}
        <Card title="EEG Session Analytics" icon="🧠" onRefresh={loadData} loading={loading}>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <Stat label="Sessions" value={ea.total_sessions ?? 0} />
            <Stat label="Channels" value={ea.total_channels ?? 0} color="text-blue-400" />
            <Stat label="Duration" value={`${(ea.total_duration_sec || 0).toFixed(0)}s`} color="text-emerald-400" />
          </div>
          {Object.keys(ea.by_modality || {}).length > 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 mb-3">
              <p className="text-[10px] uppercase font-bold text-slate-400 mb-2">By Modality</p>
              {Object.entries(ea.by_modality).map(([k, v]: any) => (
                <div key={k} className="flex justify-between text-xs py-1 border-b border-slate-900">
                  <span className="text-slate-300 uppercase">{k}</span>
                  <span className="font-mono text-cyan-400">{v}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-2">No recordings uploaded yet.</p>
          )}
          <div className="flex gap-4 mt-2">
            <Link to="/recordings" className="text-xs text-cyan-400 hover:underline">View Recordings →</Link>
            <Link to="/digital-twin" className="text-xs text-purple-400 hover:underline">Live Monitor →</Link>
          </div>
        </Card>

        {/* 3. Experiment & Model Tracking */}
        <Card title="Experiment & Model Tracking" icon="🔬" onRefresh={loadData} loading={loading}>
          <div className="grid grid-cols-4 gap-2 mb-3">
            <Stat label="Total" value={em.total ?? 0} />
            <Stat label="Done" value={em.status_counts?.completed || 0} color="text-emerald-400" />
            <Stat label="Active" value={em.status_counts?.running || 0} color="text-cyan-400" />
            <Stat label="Fail" value={em.status_counts?.failed || 0} color="text-rose-400" />
          </div>
          {em.items?.length > 0 ? (
            <div className="max-h-40 overflow-auto space-y-1">
              {em.items.slice(0, 5).map((e: any, i: number) => (
                <div key={i} className="flex justify-between items-center text-xs py-2 border-b border-slate-800/80">
                  <span className="font-medium text-white">{e.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    e.status === "completed" ? "bg-emerald-500/20 text-emerald-300" :
                    e.status === "running" ? "bg-cyan-500/20 text-cyan-300" :
                    "bg-slate-800 text-slate-400"
                  }`}>
                    {e.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyHint msg="No experiments created yet." action={<Link to="/experiments" className="text-xs text-cyan-400 hover:underline mt-2 inline-block">Create Experiment</Link>} />
          )}
        </Card>

        {/* 4. Data Quality & Integrity */}
        <Card title="Data Quality & Integrity" icon="✅" onRefresh={loadData} loading={loading}>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Stat label="Total Checks" value={dq.total ?? 0} />
            <Stat label="Flagged" value={dq.status_counts?.FLAGGED || 0} color="text-rose-400" />
          </div>
          {dq.items?.length > 0 ? (
            <div className="max-h-40 overflow-auto space-y-1">
              {dq.items.slice(0, 5).map((q: any, i: number) => (
                <div key={i} className="text-xs py-2 border-b border-slate-800/80 flex justify-between">
                  <span className="text-slate-300">Recording #{q.recording_id}</span>
                  <span className={q.status === "PASSED" ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                    {q.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyHint msg="No quality checks computed yet." />
          )}
          <div className="mt-2">
            <Link to="/anomaly" className="text-xs text-cyan-400 hover:underline">Anomaly Module →</Link>
          </div>
        </Card>
      </div>

      {/* Create Study Modal Dialog */}
      {showCreateStudy && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md text-white shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Plus size={18} className="text-cyan-400" /> Create Research Study
              </h2>
              <button onClick={() => setShowCreateStudy(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Study Title *</label>
                <input type="text" value={studyForm.title} onChange={(e) => setStudyForm({...studyForm, title: e.target.value})} className="input-glass text-xs" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Protocol ID</label>
                <input type="text" value={studyForm.protocol_id} onChange={(e) => setStudyForm({...studyForm, protocol_id: e.target.value})} className="input-glass text-xs" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Principal Investigator</label>
                <input type="text" value={studyForm.principal_investigator} onChange={(e) => setStudyForm({...studyForm, principal_investigator: e.target.value})} className="input-glass text-xs" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Enrollment Target</label>
                <input type="number" value={studyForm.enrollment_target} onChange={(e) => setStudyForm({...studyForm, enrollment_target: Number(e.target.value)})} className="input-glass text-xs" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Description</label>
                <textarea value={studyForm.description} onChange={(e) => setStudyForm({...studyForm, description: e.target.value})} rows={2} className="input-glass text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2.5 mt-5 pt-3 border-t border-slate-800">
              <button onClick={() => setShowCreateStudy(false)} className="btn-ghost text-xs py-2 px-4">Cancel</button>
              <button onClick={handleCreateStudy} disabled={creating || !studyForm.title.trim()} className="btn-primary text-xs py-2 px-5">
                {creating ? "Creating Study..." : "Create Study"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
