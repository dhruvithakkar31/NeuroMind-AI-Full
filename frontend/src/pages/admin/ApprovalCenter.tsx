import React, { useState, useEffect } from "react";
import api from "../../services/api";
import {
  UserCheck,
  UserX,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Building,
  GraduationCap,
  Clock,
  Shield,
  FileText,
  RotateCcw
} from "lucide-react";

export default function ApprovalCenter() {
  const [requests, setRequests] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total_requests: 0,
    total_in_queue: 0,
    pending_doctors: 0,
    pending_researchers: 0,
    approved_users: 0,
    rejected_requests: 0
  });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [roleFilter, setRoleFilter] = useState("all");

  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await api.get("/api/admin/approvals/stats");
      setStats(res.data);
    } catch (e: any) {
      console.error("Failed to fetch approval stats:", e);
    }
  };

  const fetchRequests = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await api.get("/api/admin/approvals", {
        params: {
          search: search || undefined,
          status_filter: statusFilter,
          role: roleFilter !== "all" ? roleFilter : undefined
        }
      });
      setRequests(res.data);
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Failed to fetch approval requests.");
    } finally {
      setLoading(false);
    }
  };

  const refreshAll = () => {
    fetchStats();
    fetchRequests();
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [statusFilter, roleFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRequests();
  };

  const handleDecision = async (userId: number, decision: "approve" | "reject") => {
    setActionLoading(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await api.post(`/api/admin/approvals/${userId}/decision`, {
        decision,
        rejection_reason: decision === "reject" ? rejectionReason : undefined
      });
      setMsg(res.data.message || `Request ${decision}d successfully!`);
      setSelectedUser(null);
      setRejectionReason("");
      refreshAll();
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const exportToCSV = () => {
    if (requests.length === 0) return;
    const headers = [
      "ID",
      "Full Name",
      "Email",
      "Requested Role",
      "Qualification",
      "Institution",
      "Experience (Years)",
      "Status",
      "Registered Date"
    ];
    const rows = requests.map((r) => [
      r.id,
      `"${r.full_name || ""}"`,
      r.email,
      r.requested_role,
      `"${r.qualification || ""}"`,
      `"${r.institution || ""}"`,
      r.experience_years || 0,
      r.status,
      r.created_at || ""
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `neuromind_approval_requests_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-amber-500/20">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">Access Approval Center</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
              Credential Verification
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Review and adjudicate privileged Doctor and Senior Researcher workspace access requests.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            disabled={requests.length === 0}
            className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-1.5 border-slate-700 hover:border-slate-600"
          >
            <FileText size={13} className="text-cyan-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={refreshAll}
            disabled={loading}
            className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-2 self-start md:self-auto"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh Queue</span>
          </button>
        </div>
      </div>

      {/* 5 Operational Metric Cards (Live Database Connected) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("pending");
            setRoleFilter("all");
          }}
          className={`glass-card p-4 border text-left transition hover:scale-[1.02] ${
            statusFilter === "pending" && roleFilter === "all"
              ? "border-cyan-400/80 bg-cyan-500/10"
              : "border-slate-800"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-slate-400">Total In Queue</span>
          <p className="text-2xl font-black text-white mt-1">{stats.total_in_queue}</p>
          <span className="text-[9px] text-slate-400 mt-0.5 block">Awaiting Verification</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("pending");
            setRoleFilter("doctor");
          }}
          className={`glass-card p-4 border text-left transition hover:scale-[1.02] ${
            statusFilter === "pending" && roleFilter === "doctor"
              ? "border-purple-400/80 bg-purple-500/20"
              : "border-purple-500/20 bg-purple-500/5"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-purple-300">Pending Doctors</span>
          <p className="text-2xl font-black text-purple-400 mt-1">{stats.pending_doctors}</p>
          <span className="text-[9px] text-purple-300/70 mt-0.5 block">Clinical Suite Requests</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("pending");
            setRoleFilter("researcher");
          }}
          className={`glass-card p-4 border text-left transition hover:scale-[1.02] ${
            statusFilter === "pending" && roleFilter === "researcher"
              ? "border-blue-400/80 bg-blue-500/20"
              : "border-blue-500/20 bg-blue-500/5"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-blue-300">Pending Researchers</span>
          <p className="text-2xl font-black text-blue-400 mt-1">{stats.pending_researchers}</p>
          <span className="text-[9px] text-blue-300/70 mt-0.5 block">Research Lab Requests</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("active");
            setRoleFilter("all");
          }}
          className={`glass-card p-4 border text-left transition hover:scale-[1.02] ${
            statusFilter === "active"
              ? "border-emerald-400/80 bg-emerald-500/20"
              : "border-emerald-500/20 bg-emerald-500/5"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-emerald-300">Approved Users</span>
          <p className="text-2xl font-black text-emerald-400 mt-1">{stats.approved_users}</p>
          <span className="text-[9px] text-emerald-300/70 mt-0.5 block">Active Workspace Access</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("rejected");
            setRoleFilter("all");
          }}
          className={`glass-card p-4 border text-left transition hover:scale-[1.02] ${
            statusFilter === "rejected"
              ? "border-rose-400/80 bg-rose-500/20"
              : "border-rose-500/20 bg-rose-500/5"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-rose-300">Rejected Requests</span>
          <p className="text-2xl font-black text-rose-400 mt-1">{stats.rejected_requests}</p>
          <span className="text-[9px] text-rose-300/70 mt-0.5 block">Denied Applications</span>
        </button>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 size={16} />
          <span>{msg}</span>
        </div>
      )}

      {err && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-fade-in">
          <AlertTriangle size={16} />
          <span>{err}</span>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="glass-card p-4 border border-slate-800 space-y-3">
        {/* Quick Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
            <Filter size={12} className="text-cyan-400" /> Filter:
          </span>
          {[
            { key: "pending", label: "Pending Review", count: stats.total_in_queue },
            { key: "active", label: "Approved Users", count: stats.approved_users },
            { key: "rejected", label: "Rejected Requests", count: stats.rejected_requests },
            { key: "all", label: "All Privileged Requests", count: stats.total_requests }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                statusFilter === tab.key
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  statusFilter === tab.key
                    ? "bg-cyan-500/30 text-cyan-200"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search & Role Dropdown */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between pt-1">
          <form onSubmit={handleSearch} className="relative flex-1 w-full">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by candidate name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-glass pl-10 text-xs w-full"
            />
          </form>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input-glass text-xs py-2 px-3 bg-slate-900 border border-slate-700"
            >
              <option value="all">Role: All Privileged</option>
              <option value="doctor">Role: Doctor Only</option>
              <option value="researcher">Role: Researcher Only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-glass text-xs py-2 px-3 bg-slate-900 border border-slate-700"
            >
              <option value="pending">Status: Pending Only</option>
              <option value="active">Status: Approved Only</option>
              <option value="rejected">Status: Rejected Only</option>
              <option value="all">Status: All Statuses</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests Table */}
      <div className="glass-card border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Requested Workspace</th>
                <th className="py-3 px-4">Qualifications & Institution</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-4">Registered Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <p className="font-semibold text-sm text-slate-300">
                      {loading ? "Loading requests..." : "No access requests matching current filters."}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {statusFilter === "pending"
                        ? "There are currently no pending requests in this queue. Try clicking 'Rejected Requests' or 'All Privileged Requests' to view resolved applications."
                        : "Try clearing search filters or selecting another role/status tab."}
                    </p>
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white text-sm">{r.full_name || "Applicant"}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                          r.requested_role === "doctor"
                            ? "bg-purple-500/20 text-purple-300 border-purple-500/30"
                            : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                        }`}
                      >
                        {r.requested_role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      <div className="flex items-center gap-1.5 font-medium">
                        <GraduationCap size={13} className="text-cyan-400" />
                        <span>{r.qualification || "Credentials on file"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                        <Building size={12} className="text-slate-500" />
                        <span>
                          {r.institution || "Affiliated Center"} • {r.experience_years || 0} yrs exp
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full inline-block ${
                          r.status === "active"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : r.status === "pending"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse"
                            : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                        }`}
                      >
                        {r.status === "active"
                          ? "Approved"
                          : r.status === "pending"
                          ? "Pending Review"
                          : "Rejected"}
                      </span>
                      {r.rejection_reason && (
                        <p
                          className="text-[10px] text-rose-400/90 mt-1 max-w-[200px] truncate"
                          title={r.rejection_reason}
                        >
                          Reason: <b>{r.rejection_reason}</b>
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {r.status === "pending" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleDecision(r.id, "approve")}
                            disabled={actionLoading}
                            className="btn-primary py-1 px-3 text-[11px] bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shadow-sm shadow-emerald-950/40"
                          >
                            <UserCheck size={12} />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => setSelectedUser(r)}
                            disabled={actionLoading}
                            className="btn-ghost py-1 px-2.5 text-[11px] text-rose-400 border-rose-500/30 hover:bg-rose-500/10 flex items-center gap-1"
                          >
                            <UserX size={12} />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : r.status === "rejected" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleDecision(r.id, "approve")}
                            disabled={actionLoading}
                            className="btn-ghost py-1 px-2.5 text-[11px] text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 flex items-center gap-1"
                            title="Re-evaluate and approve"
                          >
                            <RotateCcw size={12} />
                            <span>Re-approve</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-semibold uppercase">
                          Verified
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rejection Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-white space-y-4">
            <h3 className="font-bold text-base text-rose-400 flex items-center gap-2">
              <UserX size={18} />
              <span>Reject Access Request</span>
            </h3>
            <p className="text-xs text-slate-300">
              You are rejecting the <b>{selectedUser.requested_role}</b> access request for{" "}
              <b>
                {selectedUser.full_name} ({selectedUser.email})
              </b>
              .
            </p>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Rejection Reason (will be communicated to applicant)
              </label>
              <textarea
                rows={3}
                required
                placeholder="e.g. Incomplete credentials, unauthorized institutional affiliation..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="input-glass text-xs w-full"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="btn-ghost text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading || !rejectionReason.trim()}
                onClick={() => handleDecision(selectedUser.id, "reject")}
                className="btn-primary text-xs py-2 px-4 bg-rose-600 hover:bg-rose-500 text-white"
              >
                {actionLoading ? "Processing..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
