import React, { useState, useEffect } from "react";
import api from "../../services/api";
import {
  FileText,
  Search,
  RefreshCw,
  Activity,
  Download
} from "lucide-react";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admin/audit-logs", {
        params: {
          search: search || undefined,
          action: actionFilter !== "all" ? actionFilter : undefined,
          limit: 100
        }
      });
      setLogs(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const exportCSV = () => {
    if (logs.length === 0) return;
    const headers = ["ID", "Actor Email", "Action", "Entity Type", "Entity Name", "Summary", "IP Address", "Timestamp"];
    const rows = logs.map(l => [
      l.id,
      `"${l.actor_email || ''}"`,
      `"${l.action || ''}"`,
      `"${l.entity_type || ''}"`,
      `"${l.entity_name || ''}"`,
      `"${(l.summary || '').replace(/"/g, '""')}"`,
      `"${l.ip_address || ''}"`,
      `"${l.created_at || ''}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `neuromind_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-amber-500/20">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">Security & Audit Event Logs</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
              Immutable Trail
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Complete records of administrative decisions, role modifications, access requests, and authentication activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={exportCSV}
            className="btn-primary text-xs py-2 px-3.5 flex items-center gap-1.5"
          >
            <Download size={13} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="glass-card p-4 border border-slate-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearch} className="relative flex-1 w-full">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search audit summaries, actor emails..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-10 text-xs w-full"
          />
        </form>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="input-glass text-xs py-2 px-3 bg-slate-900 border border-slate-700 w-full sm:w-auto"
        >
          <option value="all">Action: All Recorded Actions</option>
          <option value="USER_APPROVED">USER_APPROVED</option>
          <option value="USER_REJECTED">USER_REJECTED</option>
          <option value="USER_STATUS_CHANGE">USER_STATUS_CHANGE</option>
          <option value="ROLE_CHANGE">ROLE_CHANGE</option>
          <option value="AUTH_LOGIN">AUTH_LOGIN</option>
          <option value="SETTING_UPDATED">SETTING_UPDATED</option>
        </select>
      </div>

      <div className="glass-card border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Target Entity</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {loading ? "Loading audit logs..." : "No events found matching filter."}
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4 font-mono text-slate-400">#{l.id}</td>
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400 text-[11px]">{l.action}</td>
                    <td className="py-3 px-4 font-medium text-white">{l.actor_email || "System/API"}</td>
                    <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">{l.entity_name || l.entity_type}</td>
                    <td className="py-3 px-4 text-slate-300">{l.summary}</td>
                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                      {l.created_at ? new Date(l.created_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
