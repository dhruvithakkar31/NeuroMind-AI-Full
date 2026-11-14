import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../store/useAuthStore";
import api from "../services/api";
import { User, Mail, Shield, Save, Check, ArrowLeft, AlertCircle, Lock } from "lucide-react";

export default function Profile() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.full_name || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Normalize role for display
  const role = (user?.role || "").toLowerCase();

  const roleDisplayConfig: Record<string, { label: string; cls: string }> = {
    doctor:     { label: "Doctor",     cls: "bg-purple-500/20 text-purple-300 border border-purple-500/40" },
    patient:    { label: "Patient",    cls: "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40" },
    researcher: { label: "Researcher", cls: "bg-blue-500/20 text-blue-300 border border-blue-500/40" },
    admin:      { label: "Admin",      cls: "bg-amber-500/20 text-amber-300 border border-amber-500/40" },
  };
  const roleBadge = roleDisplayConfig[role] || { label: role, cls: "bg-slate-500/20 text-slate-300 border border-slate-500/40" };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.put("/api/auth/update-profile", { full_name: name });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(e.response?.data?.detail || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6 text-white">
      <Link to="/settings" className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-400 transition">
        <ArrowLeft size={14} /> Back to Platform Settings
      </Link>

      <div className="glass-card border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        {/* Banner */}
        <div className="bg-gradient-to-r from-purple-900/60 via-slate-900 to-cyan-900/60 p-6 md:p-8 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 grid place-items-center text-2xl font-bold shadow-lg">
              {user?.full_name ? user.full_name[0].toUpperCase() : user?.email ? user.email[0].toUpperCase() : "U"}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">{user?.full_name || "Platform User"}</h1>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{user?.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${roleBadge.cls}`}>
                  {roleBadge.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Details */}
        <div className="p-6 md:p-8 space-y-6">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Account Details</h2>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle size={15} /> {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="label text-[11px] font-bold text-slate-400 block mb-1">Full Legal Name / Title</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-glass pl-11 text-xs py-2.5"
                  placeholder="Dr. Sarah Jenkins, MD"
                />
              </div>
            </div>

            <div>
              <label className="label text-[11px] font-bold text-slate-400 block mb-1">Verified Email (Read-Only)</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  value={user?.email || ""}
                  disabled
                  className="input-glass pl-11 text-xs py-2.5 opacity-60 cursor-not-allowed bg-slate-950"
                />
              </div>
            </div>

            {/* Role — Read-only, assigned by backend/admin */}
            <div>
              <label className="label text-[11px] font-bold text-slate-400 block mb-1">Assigned Role (Read-Only)</label>
              <div className="relative">
                <Shield size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  value={roleBadge.label}
                  disabled
                  className="input-glass pl-11 text-xs py-2.5 opacity-60 cursor-not-allowed bg-slate-950 capitalize"
                />
              </div>
              <p className="text-[10px] text-slate-600 mt-1 flex items-center gap-1">
                <Lock size={10} />
                Role assignment is managed by platform administrators. Contact your admin to request a role change.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            {saved ? (
              <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-semibold">
                <Check size={14} /> Profile details saved!
              </span>
            ) : <span />}

            <button
              onClick={save}
              disabled={saving}
              className="btn-primary text-xs py-2.5 px-6 shadow-lg shadow-cyan-500/20"
            >
              <Save size={14} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
