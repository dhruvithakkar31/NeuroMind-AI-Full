import React, { useState, useEffect } from "react";
import api from "../../services/api";
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Shield,
  Key,
  UserX,
  UserCheck,
  Edit2
} from "lucide-react";

export default function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await api.get("/api/admin/users", {
        params: {
          search: search || undefined,
          role: roleFilter !== "all" ? roleFilter : undefined,
          status_filter: statusFilter !== "all" ? statusFilter : undefined
        }
      });
      setUsers(res.data);
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleStatusChange = async (userId: number, newStatus: string) => {
    setActionLoading(true);
    setErr(null);
    setMsg(null);
    try {
      await api.put(`/api/admin/users/${userId}/status`, { status: newStatus });
      setMsg(`User status changed to ${newStatus}.`);
      fetchUsers();
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Status change failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRoleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !selectedRole) return;
    setActionLoading(true);
    setErr(null);
    setMsg(null);
    try {
      await api.put(`/api/admin/users/${editingUser.id}/role`, { role: selectedRole });
      setMsg(`User ${editingUser.email} role updated to ${selectedRole}.`);
      setEditingUser(null);
      fetchUsers();
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Role change failed.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-cyan-500/20">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">User Management & Directory</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
              Identity Governance
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Search, inspect, suspend, reactivate users and enforce role-based workspace permissions.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-2 self-start md:self-auto"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh Users</span>
        </button>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{msg}</span>
        </div>
      )}

      {err && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle size={16} />
          <span>{err}</span>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="glass-card p-4 border border-slate-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearch} className="relative flex-1 w-full">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by full name, email, or user ID..."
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
            <option value="all">Role: All Roles</option>
            <option value="doctor">Role: Doctor</option>
            <option value="patient">Role: Patient</option>
            <option value="researcher">Role: Researcher</option>
            <option value="admin">Role: Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-glass text-xs py-2 px-3 bg-slate-900 border border-slate-700"
          >
            <option value="all">Status: All Status</option>
            <option value="active">Status: Active</option>
            <option value="pending">Status: Pending</option>
            <option value="suspended">Status: Suspended</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-card border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Current Role</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <p className="font-semibold text-sm text-slate-300">
                      {loading ? "Loading users..." : "No users found matching current filters."}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Try clearing search or filter selections.
                    </p>
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-medium text-white">
                    <div className="font-bold text-sm">{u.full_name || "User"}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                      u.role === "doctor" ? "bg-purple-500/20 text-purple-300 border-purple-500/30" :
                      u.role === "patient" ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/30" :
                      u.role === "researcher" ? "bg-blue-500/20 text-blue-300 border-blue-500/30" :
                      "bg-amber-500/20 text-amber-300 border-amber-500/30"
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      u.status === "active" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                      u.status === "pending" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
                      "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                    }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <button
                      onClick={() => {
                        setEditingUser(u);
                        setSelectedRole(u.role);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition"
                      title="Change Role"
                    >
                      <Key size={14} />
                    </button>
                    {u.status === "active" ? (
                      <button
                        onClick={() => handleStatusChange(u.id, "suspended")}
                        disabled={actionLoading}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        title="Suspend Account"
                      >
                        <UserX size={14} />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange(u.id, "active")}
                        disabled={actionLoading}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition"
                        title="Activate / Restore Account"
                      >
                        <UserCheck size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-white space-y-4">
            <h3 className="font-bold text-base text-cyan-400 flex items-center gap-2">
              <Key size={18} />
              <span>Modify Workspace Role</span>
            </h3>
            <p className="text-xs text-slate-300">
              Update role assignment for <b>{editingUser.full_name} ({editingUser.email})</b>.
            </p>

            <form onSubmit={handleRoleUpdate} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Select Role</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="input-glass text-xs w-full bg-slate-950 border border-slate-700"
                >
                  <option value="patient">Patient (Wellness Portal)</option>
                  <option value="doctor">Doctor (Clinical Suite)</option>
                  <option value="researcher">Researcher (Research Lab)</option>
                  <option value="admin">Administrator (Platform Control)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="btn-ghost text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="btn-primary text-xs py-2 px-4"
                >
                  {actionLoading ? "Updating..." : "Save Role Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
