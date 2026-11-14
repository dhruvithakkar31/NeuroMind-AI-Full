import { useState, useEffect } from "react";
import api from "../services/api";
import { BookOpen, Plus, Search, X, AlertCircle, Link2, ExternalLink, Trash2 } from "lucide-react";

type Citation = {
  id: number;
  title: string;
  authors: string;
  year: number | null;
  doi: string;
  url: string;
  journal: string;
  abstract: string;
  experiment_id: number | null;
  created_at: string | null;
};

type Experiment = { id: number; name: string; status: string };

export default function Citations() {
  const [citations, setCitations] = useState<Citation[]>([]);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterExp, setFilterExp] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [selected, setSelected] = useState<Citation | null>(null);

  const [form, setForm] = useState({
    title: "", authors: "", year: 2024, doi: "", url: "", journal: "", abstract: "",
    experiment_id: null as number | null,
  });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const params: any = {};
    if (search) params.search = search;
    if (filterExp) params.experiment_id = filterExp;
    api.get("/api/modules/m39/citations", { params })
      .then((r) => setCitations(r.data.citations || []))
      .catch((e) => setError(`Failed: ${e.response?.data?.detail ?? e.message}`))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get("/api/modules/m11/experiments").then((r) => setExperiments(r.data.experiments || [])).catch(() => {});
    load();
  }, []);

  useEffect(() => { load(); }, [search, filterExp]);

  const handleSave = async () => {
    if (!form.title.trim()) { setError("Title required"); return; }
    setSaving(true); setError(null);
    try {
      await api.post("/api/modules/m39/citations", form);
      setShowAdd(false);
      setForm({ title: "", authors: "", year: 2024, doi: "", url: "", journal: "", abstract: "", experiment_id: null });
      load();
    } catch (e: any) {
      setError(`Failed: ${e.response?.data?.detail ?? e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleView = (id: number) => {
    const c = citations.find((x) => x.id === id);
    if (c) { setSelected(c); setShowDetails(true); }
  };

  const handleUnlink = async (id: number) => {
    try {
      await api.delete(`/api/modules/m39/citations/${id}/unlink`);
      load();
    } catch (e: any) {
      setError(`Unlink failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this citation?")) return;
    try {
      await api.delete(`/api/modules/m39/citations/${id}`);
      load();
    } catch (e: any) {
      setError(`Delete failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 border border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BookOpen size={24} className="text-cyan-400" />
            Scientific Citation Manager
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Create, reference, and link peer-reviewed publications and clinical trials directly to experiments.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="btn-primary text-xs py-2.5 px-4 flex items-center gap-1.5 shadow-lg shadow-cyan-500/20"
        >
          <Plus size={15} /> Add Citation
        </button>
      </div>

      {error && (
        <div className="glass-card p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs text-rose-400 hover:text-white underline">Dismiss</button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search publications by title, author, or journal..."
            className="input-glass pl-10 text-xs py-2.5"
          />
        </div>
        <select
          value={filterExp ?? ""}
          onChange={(e) => setFilterExp(e.target.value ? Number(e.target.value) : null)}
          className="bg-slate-900 border border-slate-700 text-xs text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-cyan-400 cursor-pointer"
        >
          <option value="">All Experiments</option>
          {experiments.map((exp) => (
            <option key={exp.id} value={exp.id}>#{exp.id} - {exp.name}</option>
          ))}
        </select>
      </div>

      {/* Citations List */}
      {loading ? (
        <div className="glass-card p-10 text-center text-xs text-slate-400">Loading citation library...</div>
      ) : citations.length === 0 ? (
        <div className="glass-card p-12 text-center border-dashed border-slate-800 space-y-2">
          <BookOpen size={32} className="mx-auto text-slate-600 mb-2" />
          <p className="text-sm font-bold text-white">No citations linked yet</p>
          <p className="text-xs text-slate-400">Add your first journal reference or clinical citation.</p>
        </div>
      ) : (
        <div className="glass-card border border-slate-800 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <th className="p-3 text-left">Publication Title</th>
                  <th className="p-3 text-left">Authors</th>
                  <th className="p-3 text-left">Year</th>
                  <th className="p-3 text-left">Journal / DOI</th>
                  <th className="p-3 text-left">Linked Experiment</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {citations.map((c) => (
                  <tr key={c.id} className="border-b border-slate-850 hover:bg-slate-800/40 transition">
                    <td className="p-3 font-bold text-white max-w-xs truncate" title={c.title}>
                      {c.title}
                    </td>
                    <td className="p-3 text-slate-300 max-w-xs truncate" title={c.authors}>
                      {c.authors || "—"}
                    </td>
                    <td className="p-3 font-mono text-purple-400 font-bold">{c.year || "—"}</td>
                    <td className="p-3 text-slate-300">
                      {c.journal && <div>{c.journal}</div>}
                      {c.doi && <span className="font-mono text-[10px] text-cyan-400">{c.doi}</span>}
                    </td>
                    <td className="p-3">
                      {c.experiment_id ? (
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-bold">
                          Exp #{c.experiment_id}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleView(c.id)}
                        className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        Inspect
                      </button>
                      {c.experiment_id && (
                        <button
                          onClick={() => handleUnlink(c.id)}
                          className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 transition"
                        >
                          Unlink
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="px-2.5 py-1 text-[11px] rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/30 transition"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Citation Dialog */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto text-white shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <BookOpen size={18} className="text-cyan-400" /> Add Citation Reference
              </h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Paper Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Deep Residual Learning for Electroencephalography Decoding"
                  className="input-glass text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Authors</label>
                <input
                  type="text"
                  value={form.authors}
                  onChange={(e) => setForm({ ...form, authors: e.target.value })}
                  placeholder="e.g. Chen, X., Jenkins, S., & Vance, M."
                  className="input-glass text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Year</label>
                  <input
                    type="number"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                    className="input-glass text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Journal / Conference</label>
                  <input
                    type="text"
                    value={form.journal}
                    onChange={(e) => setForm({ ...form, journal: e.target.value })}
                    placeholder="Nature Neuroscience / IEEE TBME"
                    className="input-glass text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">DOI</label>
                  <input
                    type="text"
                    value={form.doi}
                    onChange={(e) => setForm({ ...form, doi: e.target.value })}
                    placeholder="10.1038/s41593-024"
                    className="input-glass text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">URL</label>
                  <input
                    type="text"
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="https://doi.org/..."
                    className="input-glass text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Abstract / Key Insights</label>
                <textarea
                  value={form.abstract}
                  onChange={(e) => setForm({ ...form, abstract: e.target.value })}
                  rows={3}
                  placeholder="Summary of findings and clinical relevance..."
                  className="input-glass text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Link to Experiment (optional)</label>
                <select
                  value={form.experiment_id ?? ""}
                  onChange={(e) => setForm({ ...form, experiment_id: e.target.value ? Number(e.target.value) : null })}
                  className="input-glass text-xs cursor-pointer"
                >
                  <option value="">None (General Citation)</option>
                  {experiments.map((exp) => (
                    <option key={exp.id} value={exp.id}>#{exp.id} {exp.name} ({exp.status})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5 pt-3 border-t border-slate-800">
              <button onClick={() => setShowAdd(false)} className="btn-ghost text-xs py-2 px-4">Cancel</button>
              <button
                onClick={handleSave}
                disabled={saving || !form.title.trim()}
                className="btn-primary text-xs py-2 px-5"
              >
                {saving ? "Saving..." : "Save Citation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Dialog */}
      {showDetails && selected && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto text-white shadow-2xl">
            <div className="flex justify-between items-start pb-3 border-b border-slate-800 mb-4">
              <h2 className="text-base font-bold text-white flex-1">{selected.title}</h2>
              <button onClick={() => setShowDetails(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {selected.authors && (
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-0.5 font-bold uppercase text-[10px]">Authors:</span>
                  <span className="text-slate-200">{selected.authors}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Year:</span>
                  <span className="text-purple-400 font-bold">{selected.year || "—"}</span>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Journal:</span>
                  <span className="text-slate-200">{selected.journal || "—"}</span>
                </div>
              </div>

              {selected.doi && (
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-0.5 font-bold uppercase text-[10px]">DOI Reference:</span>
                  <a href={`https://doi.org/${selected.doi}`} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline flex items-center gap-1">
                    {selected.doi} <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {selected.abstract && (
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-1 font-bold uppercase text-[10px]">Abstract:</span>
                  <p className="text-slate-300 leading-relaxed">{selected.abstract}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 mt-5 pt-3 border-t border-slate-800">
              <button onClick={() => setShowDetails(false)} className="btn-ghost text-xs py-2 px-4">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
