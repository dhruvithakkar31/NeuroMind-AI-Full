import React, { useState } from "react";
import { UploadCloud, FileText, CheckCircle2, AlertCircle, HardDrive, Cpu, Radio, Activity } from "lucide-react";
import api from "../services/api";
import { Loading } from "../components/common";

export default function Upload() {
  const [up, setU] = useState(false);
  const [err, setE] = useState<string | null>(null);
  const [r, setR] = useState<any>(null);
  const [dragActive, setDragActive] = useState(false);

  const submit = async (f: File) => {
    setE(null);
    setU(true);
    setR(null);
    const fd = new FormData();
    fd.append("file", f);
    try {
      const { data } = await api.post("/api/recordings/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 600000,
      });
      setR(data);
    } catch (x: any) {
      setE(x.response?.data?.detail || x.message || "Failed to upload recording");
    } finally {
      setU(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      submit(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">Upload Biosignal Recording</h1>
        <p className="text-xs text-slate-400 mt-1">
          Ingest raw EEG, ECG, or EMG data in standard EDF, BDF, FIF, BrainVision (VHDR), or EEGLAB (SET) formats for automated MNE inspection.
        </p>
      </div>

      {/* Drag & Drop Card */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`glass-card p-10 md:p-14 border-2 border-dashed text-center transition-all ${
          dragActive
            ? "border-cyan-400 bg-cyan-950/20 scale-[1.01]"
            : "border-slate-700/80 hover:border-cyan-500/50 bg-slate-900/60"
        }`}
      >
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 grid place-items-center mx-auto mb-4 shadow-lg shadow-cyan-950/40">
          <UploadCloud size={32} className="animate-pulse" />
        </div>

        <h3 className="text-base font-bold text-white">Drag & drop your recording file here</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
          Compatible with EDF+, BDF, FIF, GDF, BrainVision (.vhdr), and EEGLAB (.set) (up to 500 MB)
        </p>

        <div className="mt-6 flex justify-center">
          <label className="btn-primary text-xs py-2.5 px-6 cursor-pointer shadow-lg shadow-cyan-500/20">
            <span>Browse Computer Files</span>
            <input
              type="file"
              accept=".edf,.bdf,.fif,.gdf,.vhdr,.set"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) submit(f);
              }}
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-emerald-400" /> Automated Channel Mapping</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-cyan-400" /> Sampling Frequency Detection</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-purple-400" /> MNE-Python Preprocessing</span>
        </div>
      </div>

      {/* Loading state */}
      {up && (
        <div className="glass-card p-6 border border-cyan-500/30 text-center space-y-2">
          <Loading msg="Uploading file & executing MNE signal validation..." />
        </div>
      )}

      {/* Error state */}
      {err && (
        <div className="glass-card p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-3">
          <AlertCircle size={18} className="text-rose-400 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Success / Detected Recording Overview */}
      {r && (
        <div className="glass-card p-6 border border-emerald-500/30 bg-slate-900/90 shadow-2xl animate-fade-in space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <FileText size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Recording Successfully Ingested</h3>
                <p className="text-[11px] text-slate-400">Database ID: #{r.id}</p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
              Ready for Analysis
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
              <p className="text-[10px] uppercase font-bold text-slate-500">Filename</p>
              <p className="font-mono text-cyan-400 font-semibold mt-1 truncate" title={r.filename}>
                {r.filename}
              </p>
            </div>
            <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
              <p className="text-[10px] uppercase font-bold text-slate-500">Modality</p>
              <p className="font-mono text-white font-semibold mt-1">
                {r.modality ? r.modality.toUpperCase() : "EEG"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
              <p className="text-[10px] uppercase font-bold text-slate-500">Channels</p>
              <p className="font-mono text-purple-400 font-semibold mt-1">
                {r.n_channels} Electrodes
              </p>
            </div>
            <div className="rounded-xl bg-slate-950 p-3 border border-slate-800">
              <p className="text-[10px] uppercase font-bold text-slate-500">Sample Rate</p>
              <p className="font-mono text-emerald-400 font-semibold mt-1">
                {r.sample_rate} Hz
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
