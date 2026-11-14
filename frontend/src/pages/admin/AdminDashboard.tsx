import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import {
  Users,
  ShieldCheck,
  UserCheck,
  UserX,
  AlertTriangle,
  Activity,
  Server,
  Database,
  ArrowUpRight,
  TrendingUp,
  Stethoscope,
  HeartPulse,
  FlaskConical,
  RefreshCw,
  Bell,
  Clock,
  Layers,
  Settings
} from "lucide-react";

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await api.get("/api/admin/dashboard-stats");
      setStats(res.data);
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Failed to load dashboard metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-amber-500/20">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 font-bold shadow-xl shadow-amber-950/50">
            <ShieldCheck size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">Admin Control Center</h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Super Admin Console
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Live enterprise management, credential approvals, role governance & security auditing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchStats}
            disabled={loading}
            className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-2 border-slate-700"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh Metrics</span>
          </button>
          <Link
            to="/admin/approvals"
            className="btn-primary text-xs py-2 px-4 flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
          >
            <UserCheck size={14} />
            <span>Review Approvals ({stats?.pending_users || 0})</span>
          </Link>
        </div>
      </div>

      {err && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle size={15} />
          <span>{err}</span>
        </div>
      )}

      {/* Metrics Row 1: Global User Counts */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">Total Registered Users</span>
            <Users size={16} className="text-cyan-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">{stats?.total_users ?? "—"}</p>
          <p className="text-[11px] text-emerald-400 mt-1 font-semibold flex items-center gap-1">
            <TrendingUp size={12} /> {stats?.active_users ?? 0} Active Verified
          </p>
        </div>

        <div className="glass-card p-4 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">Pending Doctor Requests</span>
            <Stethoscope size={16} className="text-purple-400" />
          </div>
          <p className="text-3xl font-extrabold text-purple-400">{stats?.pending_doctor_requests ?? 0}</p>
          <p className="text-[11px] text-slate-400 mt-1">Awaiting clinical license audit</p>
        </div>

        <div className="glass-card p-4 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">Pending Researcher Requests</span>
            <FlaskConical size={16} className="text-blue-400" />
          </div>
          <p className="text-3xl font-extrabold text-blue-400">{stats?.pending_researcher_requests ?? 0}</p>
          <p className="text-[11px] text-slate-400 mt-1">Awaiting institutional approval</p>
        </div>

        <div className="glass-card p-4 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">Suspended / Inactive</span>
            <UserX size={16} className="text-rose-400" />
          </div>
          <p className="text-3xl font-extrabold text-rose-400">{stats?.suspended_users ?? 0}</p>
          <p className="text-[11px] text-rose-300 mt-1">Access revoked</p>
        </div>
      </div>

      {/* Metrics Row 2: Role Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Doctors (Clinicians)", count: stats?.total_doctors ?? 0, icon: Stethoscope, color: "text-purple-400", border: "border-purple-500/30" },
          { label: "Patients (Clients)", count: stats?.total_patients ?? 0, icon: HeartPulse, color: "text-cyan-400", border: "border-cyan-500/30" },
          { label: "Researchers (Scientists)", count: stats?.total_researchers ?? 0, icon: FlaskConical, color: "text-blue-400", border: "border-blue-500/30" },
          { label: "Platform Administrators", count: stats?.total_admins ?? 0, icon: ShieldCheck, color: "text-amber-400", border: "border-amber-500/30" },
        ].map((item, i) => (
          <div key={i} className={`glass-card p-4 border ${item.border}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">{item.label}</span>
              <item.icon size={16} className={item.color} />
            </div>
            <p className={`text-2xl font-bold mt-2 ${item.color}`}>{item.count}</p>
          </div>
        ))}
      </div>

      {/* Two Column Section: Recent Registrations & Audit Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent Registrations Table */}
        <div className="lg:col-span-7 glass-card p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-cyan-400" />
              <h3 className="font-bold text-sm text-white">Recent User Registrations</h3>
            </div>
            <Link to="/admin/users" className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
              <span>View All Users</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="pb-2">User</th>
                  <th className="pb-2">Role</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2 text-right">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats?.recent_registrations?.map((u: any) => (
                  <tr key={u.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-2.5 font-medium text-white">
                      <div>{u.full_name}</div>
                      <div className="text-[10px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-2.5">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                        u.status === "active" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                        u.status === "pending" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
                        "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-slate-400 font-mono text-[11px]">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : "Recent"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Security Audit Activity Feed */}
        <div className="lg:col-span-5 glass-card p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-amber-400" />
              <h3 className="font-bold text-sm text-white">Live Audit Events</h3>
            </div>
            <Link to="/admin/audit-logs" className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1">
              <span>Full Audit Logs</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="space-y-3">
            {stats?.recent_activities?.map((a: any) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-cyan-400">{a.action}</span>
                  <span className="text-[10px] text-slate-500">
                    {a.created_at ? new Date(a.created_at).toLocaleTimeString() : "Just now"}
                  </span>
                </div>
                <p className="text-slate-300 text-xs">{a.summary}</p>
                <p className="text-[10px] text-slate-500">Actor: {a.actor_email}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
        <Link to="/admin/approvals" className="glass-card p-4 border border-slate-800 hover:border-amber-500/40 transition group">
          <UserCheck size={20} className="text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-sm text-white">Approval Center</h4>
          <p className="text-xs text-slate-400 mt-1">Approve doctor & researcher access requests</p>
        </Link>

        <Link to="/admin/users" className="glass-card p-4 border border-slate-800 hover:border-cyan-500/40 transition group">
          <Users size={20} className="text-cyan-400 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-sm text-white">User Management</h4>
          <p className="text-xs text-slate-400 mt-1">Search, activate, suspend, and edit roles</p>
        </Link>

        <Link to="/admin/audit-logs" className="glass-card p-4 border border-slate-800 hover:border-purple-500/40 transition group">
          <Activity size={20} className="text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-sm text-white">Audit Logs</h4>
          <p className="text-xs text-slate-400 mt-1">Security-relevant access & governance logs</p>
        </Link>

        <Link to="/admin/settings" className="glass-card p-4 border border-slate-800 hover:border-emerald-500/40 transition group">
          <Settings size={20} className="text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
          <h4 className="font-bold text-sm text-white">Platform Settings</h4>
          <p className="text-xs text-slate-400 mt-1">Configure security, storage & timeouts</p>
        </Link>
      </div>
    </div>
  );
}
