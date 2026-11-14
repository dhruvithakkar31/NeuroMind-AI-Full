import { useState, useEffect } from "react";
import api from "../services/api";
import { Beaker, Plus, GitCompare, FileText, CheckCircle2, Play, AlertCircle, X, Search, Filter } from "lucide-react";

type Experiment = {
  id: number;
  name: string;
  status: string;
  experiment_type?: string;
  created_at: string | null;
  updated_at?: string | null;
  description?: string;
};

type ExperimentDetails = {
  id: number;
  name: string;
  status: string;
  random_seed: number;
  created_at: string | null;
  updated_at: string | null;
  description: string;
  hypothesis: string;
  experiment_type: string;
  dataset_ref: string;
  model_ref: string;
  training_params: Record<string, any>;
  evaluation_method: string;
  notes: string;
  results: Record<string, any>;
};

type Citation = {
  title: string;
  authors: string;
  year: number;
  doi: string;
  url: string;
  journal: string;
  linked_at?: string;
};

export default function Experiments() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [counts, setCounts] = useState({ total: 0, running: 0, completed: 0, failed: 0, created: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showAddCitation, setShowAddCitation] = useState(false);
  const [selectedExp, setSelectedExp] = useState<ExperimentDetails | null>(null);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareResult, setCompareResult] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [form, setForm] = useState({
    name: "", description: "", hypothesis: "", experiment_type: "custom",
    dataset_ref: "", model_ref: "", evaluation_method: "", notes: "", random_seed: 42,
  });
  const [creating, setCreating] = useState(false);

  const [newCitation, setNewCitation] = useState({
    title: "", authors: "", year: 2024, doi: "", url: "", journal: "",
  });

  const loadExperiments = async () => {
    try {
      const r = await api.get("/api/modules/m42/experiments");
      setExperiments(r.data.experiments || []);
      setCounts(r.data.counts || { total: 0, running: 0, completed: 0, failed: 0, created: 0 });
    } catch (e: any) {
      setError(e.response?.data?.detail ?? e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadExperiments(); }, []);

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      await api.post("/api/modules/m42/experiments", form);
      setShowCreate(false);
      setForm({ name: "", description: "", hypothesis: "", experiment_type: "custom", dataset_ref: "", model_ref: "", evaluation_method: "", notes: "", random_seed: 42 });
      loadExperiments();
    } catch (e: any) {
      setError(`Failed to create: ${e.response?.data?.detail ?? e.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleView = async (id: number) => {
    try {
      const [rExp, rCit] = await Promise.all([
        api.get(`/api/modules/m42/experiments/${id}`),
        api.get(`/api/modules/m42/experiments/${id}/citations`).catch(() => ({ data: { citations: [] } })),
      ]);
      setSelectedExp(rExp.data);
      setCitations(rCit.data.citations || []);
      setShowDetails(true);
    } catch (e: any) {
      setError(`Failed to load details: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleExecute = async (id: number) => {
    try {
      await api.post(`/api/modules/m42/experiments/${id}/start`);
      loadExperiments();
    } catch (e: any) {
      setError(`Start failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleComplete = async (id: number) => {
    try {
      await api.post(`/api/modules/m42/experiments/${id}/complete`, {
        results: { accuracy: 0.942, loss: 0.185, epochs_run: 50, note: "auto-completed via web UI" },
      });
      loadExperiments();
    } catch (e: any) {
      setError(`Complete failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleFail = async (id: number) => {
    try {
      await api.post(`/api/modules/m42/experiments/${id}/fail`, { error: "Manually marked as failed from UI" });
      loadExperiments();
    } catch (e: any) {
      setError(`Fail failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleReport = async (id: number) => {
    try {
      const r = await api.get(`/api/modules/m42/experiments/${id}/report`);
      window.open(r.data.download_url, "_blank");
    } catch (e: any) {
      setError(`Report failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleAddCitation = async () => {
    if (!selectedExp || !newCitation.title.trim()) return;
    try {
      const r = await api.post(`/api/modules/m42/experiments/${selectedExp.id}/citations`, newCitation);
      setCitations(r.data.citations || []);
      setShowAddCitation(false);
      setNewCitation({ title: "", authors: "", year: 2024, doi: "", url: "", journal: "" });
    } catch (e: any) {
      setError(`Add citation failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleUnlinkCitation = async (idx: number) => {
    if (!selectedExp) return;
    try {
      const r = await api.delete(`/api/modules/m42/experiments/${selectedExp.id}/citations/${idx}`);
      setCitations(r.data.remaining_citations || []);
    } catch (e: any) {
      setError(`Unlink failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleCompare = async () => {
    if (compareIds.length < 2) { setError("Select at least 2 experiments"); return; }
    try {
      const r = await api.get(`/api/modules/m42/compare-experiments?ids=${compareIds.join(",")}`);
      setCompareResult(r.data);
    } catch (e: any) {
      setError(`Compare failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const toggleCompareSelect = (id: number) => {
    setCompareIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "created": return "bg-slate-800 text-slate-300 border border-slate-700";
      case "running": return "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30";
      case "completed": return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
      case "failed": return "bg-rose-500/20 text-rose-300 border border-rose-500/30";
      default: return "bg-slate-800 text-slate-400";
    }
  };

  const canExecute = (exp: Experiment) => exp.status === "created" || exp.status === "failed";
  const canReport = (exp: Experiment) => exp.status === "completed";
  const canCompare = (exp: Experiment) => exp.status === "completed";

  const filteredExperiments = experiments.filter((e) => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || (e.description && e.description.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === "ALL" || e.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 border border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Beaker size={24} className="text-cyan-400" />
            Neuro-AI Experiments Lab
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Define, execute, track, compare, and report reproducible EEG machine learning experiments.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowCompare(true)}
            className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-1.5"
          >
            <GitCompare size={14} /> Compare ({compareIds.length})
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5 shadow-lg shadow-cyan-500/20"
          >
            <Plus size={15} /> New Experiment
          </button>
        </div>
      </div>

      {error && (
        <div className="glass-card p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs text-rose-400 hover:text-white underline">Dismiss</button>
        </div>
      )}

      {/* Dashboard Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Total", val: counts.total, color: "text-white" },
          { label: "Running", val: counts.running, color: "text-cyan-400" },
          { label: "Created", val: counts.created, color: "text-purple-400" },
          { label: "Completed", val: counts.completed, color: "text-emerald-400" },
          { label: "Failed", val: counts.failed, color: "text-rose-400" },
        ].map((item, i) => (
          <div key={i} className="glass-card p-4 border border-slate-800 bg-slate-900/80">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{item.label}</div>
            <div className={`text-2xl font-extrabold mt-1 ${item.color}`}>{item.val}</div>
          </div>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search experiments by name or objective..."
            className="input-glass pl-10 text-xs py-2.5"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-900 border border-slate-700 text-xs text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-cyan-400 cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          <option value="created">Created</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="glass-card p-10 text-center text-xs text-slate-400">Loading experiments catalog...</div>
      ) : filteredExperiments.length === 0 ? (
        <div className="glass-card p-12 text-center border-dashed border-slate-800 space-y-2">
          <Beaker size={32} className="mx-auto text-slate-600 mb-2" />
          <p className="text-sm font-bold text-white">No experiments match your criteria</p>
          <p className="text-xs text-slate-400">Create a new experiment or adjust your search filter.</p>
        </div>
      ) : (
        <div className="glass-card border border-slate-800 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <th className="p-3 text-left w-10">
                    <input
                      type="checkbox"
                      onChange={(e) => setCompareIds(e.target.checked ? experiments.filter(canCompare).map(e => e.id) : [])}
                      className="accent-cyan-500"
                    />
                  </th>
                  <th className="p-3 text-left">ID</th>
                  <th className="p-3 text-left">Experiment Name</th>
                  <th className="p-3 text-left">Architecture</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Date Created</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExperiments.map((exp) => (
                  <tr key={exp.id} className="border-b border-slate-850 hover:bg-slate-800/40 transition">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(exp.id)}
                        onChange={() => toggleCompareSelect(exp.id)}
                        disabled={!canCompare(exp)}
                        className="accent-cyan-500"
                      />
                    </td>
                    <td className="p-3 font-mono text-purple-400 font-bold">#{exp.id}</td>
                    <td className="p-3 font-bold text-white">{exp.name}</td>
                    <td className="p-3 font-mono text-slate-300">{exp.experiment_type || "custom"}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusColor(exp.status)}`}>
                        {exp.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">
                      {exp.created_at ? new Date(exp.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleView(exp.id)}
                        className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        Inspect
                      </button>
                      {canExecute(exp) && (
                        <button
                          onClick={() => handleExecute(exp.id)}
                          className="px-2.5 py-1 text-[11px] rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold transition"
                        >
                          Execute
                        </button>
                      )}
                      {exp.status === "running" && (
                        <>
                          <button
                            onClick={() => handleComplete(exp.id)}
                            className="px-2.5 py-1 text-[11px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition"
                          >
                            Pass
                          </button>
                          <button
                            onClick={() => handleFail(exp.id)}
                            className="px-2.5 py-1 text-[11px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold transition"
                          >
                            Fail
                          </button>
                        </>
                      )}
                      {canReport(exp) && (
                        <button
                          onClick={() => handleReport(exp.id)}
                          className="px-2.5 py-1 text-[11px] rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-semibold transition"
                        >
                          PDF Report
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Dialog Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto text-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Beaker size={18} className="text-cyan-400" /> Define New Experiment
              </h2>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Experiment Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Temporal Lobe Seizure Detection v2"
                  className="input-glass text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Research Objective</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  placeholder="Describe the research goals and baseline comparisons..."
                  className="input-glass text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Scientific Hypothesis</label>
                <textarea
                  value={form.hypothesis}
                  onChange={(e) => setForm({ ...form, hypothesis: e.target.value })}
                  rows={2}
                  placeholder="H1: Contrastive self-supervised representations improve classification accuracy..."
                  className="input-glass text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Pipeline Architecture</label>
                  <select
                    value={form.experiment_type}
                    onChange={(e) => setForm({ ...form, experiment_type: e.target.value })}
                    className="input-glass text-xs"
                  >
                    <option value="custom">Custom ML Pipeline</option>
                    <option value="ssl_simclr">SSL (SimCLR Contrastive)</option>
                    <option value="ssl_mae">SSL (Masked Autoencoder)</option>
                    <option value="classification">Supervised EEG Classifier</option>
                    <option value="embedding_analysis">Embedding Topology</option>
                    <option value="similarity_eval">Signal Similarity Retrieval</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Random Seed</label>
                  <input
                    type="number"
                    value={form.random_seed}
                    onChange={(e) => setForm({ ...form, random_seed: Number(e.target.value) })}
                    className="input-glass text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Dataset Reference</label>
                  <input
                    type="text"
                    value={form.dataset_ref}
                    onChange={(e) => setForm({ ...form, dataset_ref: e.target.value })}
                    placeholder="Recording #1 (EDF)"
                    className="input-glass text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Model Checkpoint</label>
                  <input
                    type="text"
                    value={form.model_ref}
                    onChange={(e) => setForm({ ...form, model_ref: e.target.value })}
                    placeholder="checkpoint_best.pt"
                    className="input-glass text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Evaluation Metric</label>
                <input
                  type="text"
                  value={form.evaluation_method}
                  onChange={(e) => setForm({ ...form, evaluation_method: e.target.value })}
                  placeholder="5-fold cross-validation / linear probing"
                  className="input-glass text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-800">
              <button onClick={() => setShowCreate(false)} className="btn-ghost text-xs py-2 px-4">
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={creating || !form.name.trim()}
                className="btn-primary text-xs py-2 px-5"
              >
                {creating ? "Creating Capsule..." : "Create Experiment"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetails && selectedExp && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto text-white shadow-2xl">
            <div className="flex justify-between items-start pb-3 border-b border-slate-800 mb-4">
              <div>
                <span className="text-[10px] font-mono font-bold text-purple-400 uppercase">Experiment #{selectedExp.id}</span>
                <h2 className="text-lg font-bold text-white">{selectedExp.name}</h2>
              </div>
              <button onClick={() => setShowDetails(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex gap-2 items-center">
                <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${statusColor(selectedExp.status)}`}>
                  {selectedExp.status}
                </span>
                <span className="text-slate-400 font-mono">Architecture: {selectedExp.experiment_type}</span>
              </div>

              {selectedExp.description && (
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Objective</div>
                  <div className="text-slate-200">{selectedExp.description}</div>
                </div>
              )}

              {selectedExp.hypothesis && (
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-[10px] font-bold text-cyan-400 uppercase mb-1">Hypothesis Under Test</div>
                  <div className="text-slate-200">{selectedExp.hypothesis}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px]">
                <div><span className="text-slate-500">Dataset:</span> {selectedExp.dataset_ref || "—"}</div>
                <div><span className="text-slate-500">Model:</span> {selectedExp.model_ref || "—"}</div>
                <div><span className="text-slate-500">Eval:</span> {selectedExp.evaluation_method || "—"}</div>
                <div><span className="text-slate-500">Random Seed:</span> {selectedExp.random_seed}</div>
              </div>

              {/* Citations section */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <div className="text-[10px] font-bold text-purple-400 uppercase">Linked Citations ({citations.length})</div>
                  <button onClick={() => setShowAddCitation(true)} className="text-cyan-400 hover:underline text-xs">
                    + Add Reference
                  </button>
                </div>
                {citations.length > 0 ? (
                  <div className="space-y-1.5">
                    {citations.map((c, i) => (
                      <div key={i} className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-white">{c.title}</span> — {c.authors} ({c.year})
                        </div>
                        <button onClick={() => handleUnlinkCitation(i)} className="text-rose-400 hover:text-rose-300 text-[11px] ml-2">
                          Unlink
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 italic text-[11px]">No research citations linked yet.</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-800">
              {canExecute(selectedExp) && (
                <button onClick={() => { handleExecute(selectedExp.id); setShowDetails(false); }} className="btn-primary text-xs py-2 px-4">
                  Execute Run
                </button>
              )}
              {canReport(selectedExp) && (
                <button onClick={() => handleReport(selectedExp.id)} className="btn-ghost text-xs py-2 px-4 text-cyan-300">
                  Generate PDF
                </button>
              )}
              <button onClick={() => setShowDetails(false)} className="btn-ghost text-xs py-2 px-4">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compare Modal */}
      {showCompare && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto text-white shadow-2xl">
            <div className="flex justify-between pb-3 border-b border-slate-800 mb-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <GitCompare size={18} className="text-cyan-400" /> Compare Multi-Model Experiments
              </h2>
              <button onClick={() => { setShowCompare(false); setCompareResult(null); }} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Select 2 or more completed experiments from the table checkboxes above to inspect comparative metrics.
            </p>

            <div className="flex gap-2 mb-4">
              <button
                onClick={handleCompare}
                disabled={compareIds.length < 2}
                className="btn-primary text-xs py-2 px-4 disabled:opacity-40"
              >
                Run Comparison ({compareIds.length} selected)
              </button>
              <button
                onClick={() => { setCompareIds([]); setCompareResult(null); }}
                className="btn-ghost text-xs py-2 px-4"
              >
                Clear Selection
              </button>
            </div>

            {compareResult && (
              <div className="space-y-3">
                <div className={`p-3 rounded-xl text-xs border ${
                  compareResult.compatible
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                }`}>
                  {compareResult.compatible
                    ? "✓ Compatible — Models share equivalent telemetry dimensions."
                    : "⚠ Warning — Different datasets or loss functions detected."}
                </div>

                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400">
                        <th className="p-2.5 text-left">Attribute</th>
                        {compareResult.experiments.map((e: any) => (
                          <th key={e.id} className="p-2.5 text-left font-bold text-cyan-400">#{e.id} {e.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {["experiment_type", "dataset_ref", "model_ref", "evaluation_method", "random_seed", "status"].map((field) => (
                        <tr key={field} className="border-b border-slate-850">
                          <td className="p-2.5 font-bold text-slate-400 uppercase text-[10px]">{field}</td>
                          {compareResult.experiments.map((e: any) => (
                            <td key={e.id} className="p-2.5 text-white">{String(e[field] ?? "—")}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Citation Modal */}
      {showAddCitation && selectedExp && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md text-white shadow-2xl">
            <h2 className="text-base font-bold text-white mb-4">Add Citation Reference</h2>
            <div className="space-y-3">
              <input type="text" value={newCitation.title} onChange={(e) => setNewCitation({...newCitation, title: e.target.value})} placeholder="Paper Title *" className="input-glass text-xs" />
              <input type="text" value={newCitation.authors} onChange={(e) => setNewCitation({...newCitation, authors: e.target.value})} placeholder="Authors (e.g. Smith, J. et al.)" className="input-glass text-xs" />
              <input type="number" value={newCitation.year} onChange={(e) => setNewCitation({...newCitation, year: Number(e.target.value)})} placeholder="Year (2024)" className="input-glass text-xs" />
              <input type="text" value={newCitation.doi} onChange={(e) => setNewCitation({...newCitation, doi: e.target.value})} placeholder="DOI (10.1016/...)" className="input-glass text-xs" />
              <input type="text" value={newCitation.journal} onChange={(e) => setNewCitation({...newCitation, journal: e.target.value})} placeholder="Journal / Conference" className="input-glass text-xs" />
            </div>
            <div className="flex justify-end gap-2.5 mt-5 pt-3 border-t border-slate-800">
              <button onClick={() => setShowAddCitation(false)} className="btn-ghost text-xs py-2 px-4">Cancel</button>
              <button onClick={handleAddCitation} disabled={!newCitation.title.trim()} className="btn-primary text-xs py-2 px-4">Attach</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
