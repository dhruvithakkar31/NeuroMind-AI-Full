import React, { useState, useEffect } from "react";
import api from "../../services/api";
import {
  Settings,
  Save,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Shield,
  Lock,
  Database,
  Bell,
  Cpu
} from "lucide-react";

export default function PlatformSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const fetchSettings = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await api.get("/api/admin/settings");
      setSettings(res.data);
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdate = async (key: string, value: string) => {
    setSavingKey(key);
    setMsg(null);
    setErr(null);
    try {
      await api.put(`/api/admin/settings/${key}`, { value });
      setSettings(prev => ({ ...prev, [key]: value }));
      setMsg(`Setting '${key}' updated successfully!`);
    } catch (e: any) {
      setErr(e.response?.data?.detail || e.message || "Save failed.");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-emerald-500/20">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">Platform Settings & Enterprise Config</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              Live Database Config
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Global operational parameters, security switches, upload limits, and credential policies.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          disabled={loading}
          className="btn-ghost text-xs py-2 px-3.5 flex items-center gap-1.5"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Reload Config</span>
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

      {/* Settings Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Security & Access Policies */}
        <div className="glass-card p-6 border border-slate-800 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Shield size={18} className="text-cyan-400" />
            <h3 className="font-bold text-sm text-white">Registration & Access Governance</h3>
          </div>

          <div className="space-y-4 text-xs">
            {/* Allow Public Signup */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <p className="font-bold text-white">Public Patient Self-Registration</p>
                <p className="text-[11px] text-slate-400">Allow users to register public Patient accounts</p>
              </div>
              <button
                onClick={() => handleUpdate("allow_public_signup", settings["allow_public_signup"] === "true" ? "false" : "true")}
                disabled={savingKey === "allow_public_signup"}
                className={`py-1 px-3 rounded-lg text-xs font-bold transition ${
                  settings["allow_public_signup"] === "true"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                }`}
              >
                {settings["allow_public_signup"] === "true" ? "Enabled" : "Disabled"}
              </button>
            </div>

            {/* Doctor Approval Required */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <p className="font-bold text-white">Require Manual Approval for Doctors</p>
                <p className="text-[11px] text-slate-400">Route all doctor registrations to Approval Center</p>
              </div>
              <button
                onClick={() => handleUpdate("doctor_approval_required", settings["doctor_approval_required"] === "true" ? "false" : "true")}
                disabled={savingKey === "doctor_approval_required"}
                className={`py-1 px-3 rounded-lg text-xs font-bold transition ${
                  settings["doctor_approval_required"] === "true"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {settings["doctor_approval_required"] === "true" ? "Enforced" : "Automatic"}
              </button>
            </div>

            {/* Researcher Approval Required */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <p className="font-bold text-white">Require Manual Approval for Researchers</p>
                <p className="text-[11px] text-slate-400">Route researcher requests to Approval Center</p>
              </div>
              <button
                onClick={() => handleUpdate("researcher_approval_required", settings["researcher_approval_required"] === "true" ? "false" : "true")}
                disabled={savingKey === "researcher_approval_required"}
                className={`py-1 px-3 rounded-lg text-xs font-bold transition ${
                  settings["researcher_approval_required"] === "true"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {settings["researcher_approval_required"] === "true" ? "Enforced" : "Automatic"}
              </button>
            </div>

            {/* Maintenance Mode */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <p className="font-bold text-white">Platform Maintenance Mode</p>
                <p className="text-[11px] text-slate-400">Restrict non-admin access during database updates</p>
              </div>
              <button
                onClick={() => handleUpdate("maintenance_mode", settings["maintenance_mode"] === "true" ? "false" : "true")}
                disabled={savingKey === "maintenance_mode"}
                className={`py-1 px-3 rounded-lg text-xs font-bold transition ${
                  settings["maintenance_mode"] === "true"
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {settings["maintenance_mode"] === "true" ? "ACTIVE (Locked)" : "Disabled (Open)"}
              </button>
            </div>
          </div>
        </div>

        {/* Operational Limits & Uploads */}
        <div className="glass-card p-6 border border-slate-800 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Cpu size={18} className="text-amber-400" />
            <h3 className="font-bold text-sm text-white">Limits & Telemetry Storage</h3>
          </div>

          <div className="space-y-4 text-xs">
            {/* Platform Brand Name */}
            <div>
              <label className="text-xs text-slate-400 block mb-1 font-medium">Platform Title</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings["platform_name"] || ""}
                  onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })}
                  className="input-glass text-xs flex-1"
                />
                <button
                  onClick={() => handleUpdate("platform_name", settings["platform_name"] || "NeuroMind AI")}
                  disabled={savingKey === "platform_name"}
                  className="btn-primary py-2 px-3 text-xs"
                >
                  <Save size={13} />
                </button>
              </div>
            </div>

            {/* Max Upload Size */}
            <div>
              <label className="text-xs text-slate-400 block mb-1 font-medium">Max EDF / BDF Upload Size (MB)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={settings["max_upload_size_mb"] || "100"}
                  onChange={(e) => setSettings({ ...settings, max_upload_size_mb: e.target.value })}
                  className="input-glass text-xs flex-1"
                />
                <button
                  onClick={() => handleUpdate("max_upload_size_mb", settings["max_upload_size_mb"] || "100")}
                  disabled={savingKey === "max_upload_size_mb"}
                  className="btn-primary py-2 px-3 text-xs"
                >
                  <Save size={13} />
                </button>
              </div>
            </div>

            {/* Session Timeout */}
            <div>
              <label className="text-xs text-slate-400 block mb-1 font-medium">JWT Session Expiry (Minutes)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={settings["session_timeout_minutes"] || "60"}
                  onChange={(e) => setSettings({ ...settings, session_timeout_minutes: e.target.value })}
                  className="input-glass text-xs flex-1"
                />
                <button
                  onClick={() => handleUpdate("session_timeout_minutes", settings["session_timeout_minutes"] || "60")}
                  disabled={savingKey === "session_timeout_minutes"}
                  className="btn-primary py-2 px-3 text-xs"
                >
                  <Save size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
