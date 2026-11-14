import React, { useState, useEffect } from "react";
import api from "../../services/api";
import {
  Bell,
  CheckCheck,
  Check,
  Trash2,
  AlertTriangle,
  Info,
  ShieldAlert,
  RefreshCw,
  Filter
} from "lucide-react";

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("all");

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admin/notifications", {
        params: {
          category: categoryFilter !== "all" ? categoryFilter : undefined
        }
      });
      setNotifications(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [categoryFilter]);

  const markRead = async (id: number) => {
    try {
      await api.put(`/api/admin/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/api/admin/notifications/read-all");
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNote = async (id: number) => {
    try {
      await api.delete(`/api/admin/notifications/${id}`);
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-blue-500/20">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">System & Audit Notifications</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40">
              Live In-App Dispatch
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time security triggers, access requests, and credential state changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchNotes}
            disabled={loading}
            className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={markAllRead}
            className="btn-primary text-xs py-2 px-3.5 flex items-center gap-1.5"
          >
            <CheckCheck size={14} />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { key: "all", label: "All Alerts" },
          { key: "request", label: "Access Requests" },
          { key: "approval", label: "Approval Decisions" },
          { key: "security", label: "Security & Role Changes" },
          { key: "system", label: "System Operational" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setCategoryFilter(tab.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              categoryFilter === tab.key
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="glass-card border border-slate-800 divide-y divide-slate-800">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            {loading ? "Loading notifications..." : "No operational alerts recorded in database for this filter."}
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex items-start justify-between gap-4 transition ${
                n.is_read ? "opacity-60 bg-transparent" : "bg-slate-900/40"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-xl mt-0.5 ${
                  n.category === "approval" || n.category === "request" ? "bg-amber-500/20 text-amber-400" :
                  n.category === "security" ? "bg-rose-500/20 text-rose-400" :
                  "bg-cyan-500/20 text-cyan-400"
                }`}>
                  {n.category === "security" ? <ShieldAlert size={16} /> : <Bell size={16} />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-white">{n.title}</h4>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">
                    {n.created_at ? new Date(n.created_at).toLocaleString() : "Just now"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {!n.is_read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                    title="Mark as Read"
                  >
                    <Check size={14} />
                  </button>
                )}
                <button
                  onClick={() => deleteNote(n.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                  title="Delete Notification"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
