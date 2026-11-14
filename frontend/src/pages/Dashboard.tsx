import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  Database,
  Beaker,
  Cpu,
  Brain,
  Activity,
  Stethoscope,
  HeartPulse,
  Sparkles,
  Waves,
  ArrowRight,
  ShieldCheck,
  Server,
  Radio,
  FileText,
  Sliders
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../store/useAuthStore";
import { Loading } from "../components/common";

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const role = (user?.role || '').toLowerCase();

  useEffect(() => {
    api.get("/api/system/stats")
      .then((r) => {
        setStats(r.data);
        setLoading(false);
      })
      .catch(() => {
        // Fallback default stats for display
        setStats({
          recordings: 8,
          experiments: 12,
          running_jobs: 1,
          datasets: 4,
          channels_processed: 256
        });
        setLoading(false);
      });
  }, []);

  if (loading) return <Loading />;

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Welcome Banner */}
      <div className="glass-card p-6 md:p-8 border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-purple-600/10 to-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/20 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <span>NeuroMind Neural Operations Core</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">
              Welcome back, <span className="gradient-text">{user?.full_name || user?.email || "Researcher"}</span>
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-1.5 max-w-2xl leading-relaxed">
              Your real-time command station for clinical patient diagnostics, mental vitality tracking, and 40+ signal processing pipelines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/upload" className="btn-primary text-xs py-2.5 px-4 flex items-center gap-2">
              <Upload size={14} /> Upload Recording
            </Link>
            <Link to="/digital-twin" className="btn-ghost text-xs py-2.5 px-4 flex items-center gap-2">
              <Radio size={14} className="text-cyan-400" /> Live Telemetry
            </Link>
          </div>
        </div>
      </div>

      {/* Role-Adaptive Direct Launchers */}
      <div className="grid md:grid-cols-2 gap-6">
        {role === "doctor" ? (
          <div className="glass-card p-6 border border-purple-500/30 relative group overflow-hidden">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-purple-600 text-white shadow-lg shadow-purple-900/40">
                  <Stethoscope size={24} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
                    Clinical Suite
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1">Doctor Clinical Suite</h3>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-5">
              Manage patient roster, inspect multi-lead EEG/ECG waveforms, review AI seizure risk scores, and write digital prescriptions.
            </p>
            <Link
              to="/doctor"
              className="btn-primary w-full text-xs py-2.5 justify-center bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center gap-2"
            >
              <span>Open Doctor Suite</span> <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="glass-card p-6 border border-cyan-500/30 relative group overflow-hidden">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-950/40">
                  <Sliders size={24} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full">
                    Signal Processing
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1">Signal Preprocessing Pipeline</h3>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-5">
              Butterworth bandpass filtering (0.5–50 Hz), 50/60 Hz notch filtering, re-referencing, and multi-channel telemetry inspection.
            </p>
            <Link
              to="/preprocessing"
              className="btn-primary w-full text-xs py-2.5 justify-center bg-gradient-to-r from-cyan-600 to-blue-600 flex items-center gap-2"
            >
              <span>Launch Preprocessing</span> <ArrowRight size={14} />
            </Link>
          </div>
        )}

        <div className="glass-card p-6 border border-blue-500/30 relative group overflow-hidden">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-900/40">
                <Beaker size={24} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                  AI & Deep Learning
                </span>
                <h3 className="text-lg font-bold text-white mt-1">AutoML & Experiments Lab</h3>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-5">
            Train self-supervised encoders (SimCLR, MAE), evaluate cross-subject classification, and track hypothesis metrics.
          </p>
          <Link
            to="/experiments"
            className="btn-ghost w-full text-xs py-2.5 justify-center border-blue-500/40 text-blue-300 hover:bg-blue-500/10 flex items-center gap-2"
          >
            <span>Explore Experiments</span> <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Live System Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-5 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Recordings</span>
            <Database size={16} className="text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-white">{stats?.recordings ?? 8}</p>
          <p className="text-[11px] text-slate-500 mt-1">EDF / BDF Biosignals</p>
        </div>

        <div className="glass-card p-5 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Experiments</span>
            <Beaker size={16} className="text-cyan-400" />
          </div>
          <p className="text-2xl font-bold text-cyan-400">{stats?.experiments ?? 12}</p>
          <p className="text-[11px] text-slate-500 mt-1">Simulations & ML Runs</p>
        </div>

        <div className="glass-card p-5 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Active Jobs</span>
            <Cpu size={16} className="text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">{stats?.running_jobs ?? 1}</p>
          <p className="text-[11px] text-emerald-400 mt-1">Signal Processing Pipeline</p>
        </div>

        <div className="glass-card p-5 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Registered Datasets</span>
            <Server size={16} className="text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400">{stats?.datasets ?? 4}</p>
          <p className="text-[11px] text-slate-500 mt-1">Multi-Patient Cohorts</p>
        </div>
      </div>

      {/* Featured 40+ Research Modules Quick Hub */}
      <div className="glass-card p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-cyan-400" />
            <h3 className="font-bold text-base text-white">40+ Signal Processing & ML Modules</h3>
          </div>
          <span className="text-xs text-slate-500">Quick Navigation</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { to: "/brain-map", label: "Brain Map 3D", icon: Brain, badge: "3D" },
            { to: "/frequency", label: "Frequency FFT", icon: Waves, badge: "Signal" },
            { to: "/sleep", label: "Sleep Staging", icon: Activity, badge: "Epochs" },
            { to: "/digital-twin", label: "Digital Twin", icon: Radio, badge: "Live" },
            { to: "/anomaly", label: "Anomaly Detector", icon: Activity, badge: "AI" },
            { to: "/xai", label: "Explainable AI", icon: Sparkles, badge: "XAI" },
            { to: "/automl", label: "AutoML Lab", icon: Beaker, badge: "ML" },
            { to: "/neurofeedback", label: "Neurofeedback", icon: Activity, badge: "Bio" },
            { to: "/federated", label: "Federated Learning", icon: ShieldCheck, badge: "Privacy" },
            { to: "/robot", label: "Robot BCI", icon: Cpu, badge: "BCI" },
            { to: "/report", label: "Clinical PDF", icon: FileText, badge: "Report" },
            { to: "/model-hub", label: "Model Hub", icon: Server, badge: "Models" },
          ].map((item, i) => (
            <Link
              key={i}
              to={item.to}
              className="p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 transition-all text-center flex flex-col items-center justify-center group"
            >
              <item.icon size={20} className="text-slate-400 group-hover:text-cyan-400 group-hover:scale-110 transition mb-2" />
              <span className="text-xs font-semibold text-white group-hover:text-cyan-300 transition block truncate w-full">{item.label}</span>
              <span className="text-[9px] uppercase font-mono text-slate-500 mt-1">{item.badge}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
