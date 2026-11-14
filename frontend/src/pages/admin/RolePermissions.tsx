import React, { useState } from "react";
import {
  Shield,
  Key,
  Check,
  X,
  Lock,
  Eye,
  FileText,
  Activity,
  AlertTriangle,
  Stethoscope,
  HeartPulse,
  FlaskConical,
  ShieldCheck
} from "lucide-react";

export default function RolePermissions() {
  const [selectedRole, setSelectedRole] = useState("doctor");

  const matrix = [
    { feature: "Doctor Clinical Suite (/doctor/*)", doctor: true, patient: false, researcher: false, admin: false },
    { feature: "Patient Wellness Hub (/patient/*)", doctor: false, patient: true, researcher: false, admin: false },
    { feature: "Research Lab & AutoML (/research/*)", doctor: false, patient: false, researcher: true, admin: false },
    { feature: "Admin Control Center (/admin/*)", doctor: false, patient: false, researcher: false, admin: true },
    { feature: "Upload EDF / BDF Files", doctor: true, patient: false, researcher: true, admin: false },
    { feature: "Multi-Lead EEG / ECG Analysis", doctor: true, patient: false, researcher: true, admin: false },
    { feature: "Prescriptions & Clinical Diagnostics", doctor: true, patient: false, researcher: false, admin: false },
    { feature: "Personal Wellness Reports", doctor: false, patient: true, researcher: false, admin: false },
    { feature: "Credential Approval Center", doctor: false, patient: false, researcher: false, admin: true },
    { feature: "Audit Log & Security Monitoring", doctor: false, patient: false, researcher: false, admin: true },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      {/* Header */}
      <div className="glass-card p-6 border border-purple-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white">Role & Permission Governance</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
              Access Matrix
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Enforced at backend FastAPI router dependencies and verified by JWT claims.
          </p>
        </div>
      </div>

      {/* Role Selector Badges */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { id: "doctor", name: "Doctor", desc: "Clinical analysis & patient records", icon: Stethoscope, color: "text-purple-400", border: "border-purple-500/40" },
          { id: "patient", name: "Patient", desc: "Personal telemetry & therapy", icon: HeartPulse, color: "text-cyan-400", border: "border-cyan-500/40" },
          { id: "researcher", name: "Researcher", desc: "AutoML, SSL & algorithms", icon: FlaskConical, color: "text-blue-400", border: "border-blue-500/40" },
          { id: "admin", name: "Administrator", desc: "Platform audit & approvals", icon: ShieldCheck, color: "text-amber-400", border: "border-amber-500/40" },
        ].map((r) => (
          <button
            key={r.id}
            onClick={() => setSelectedRole(r.id)}
            className={`p-4 rounded-2xl glass-card border text-left transition-all ${
              selectedRole === r.id ? `${r.border} bg-slate-800/80 shadow-lg` : "border-slate-800 hover:border-slate-700"
            }`}
          >
            <r.icon size={20} className={r.color} />
            <h4 className="font-bold text-sm text-white mt-2">{r.name}</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">{r.desc}</p>
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      <div className="glass-card border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-sm text-white">Strict Workspace & API Authorization Matrix</h3>
          <span className="text-[11px] text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
            Enforced by FastAPI backend
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Protected Capability</th>
                <th className="py-3 px-4 text-center">Doctor</th>
                <th className="py-3 px-4 text-center">Patient</th>
                <th className="py-3 px-4 text-center">Researcher</th>
                <th className="py-3 px-4 text-center">Administrator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {matrix.map((row, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-medium text-slate-200">
                    {row.feature}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.doctor ? <Check size={16} className="text-emerald-400 mx-auto" /> : <X size={16} className="text-rose-500/50 mx-auto" />}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.patient ? <Check size={16} className="text-emerald-400 mx-auto" /> : <X size={16} className="text-rose-500/50 mx-auto" />}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.researcher ? <Check size={16} className="text-emerald-400 mx-auto" /> : <X size={16} className="text-rose-500/50 mx-auto" />}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.admin ? <Check size={16} className="text-emerald-400 mx-auto" /> : <X size={16} className="text-rose-500/50 mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
