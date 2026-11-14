import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../store/useAuthStore";
import api from "../../services/api";
import {
  Stethoscope,
  Users,
  Activity,
  Brain,
  AlertTriangle,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Send,
  PlusCircle,
  Eye,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Sparkles,
  PhoneCall,
  Calendar,
  Lock,
  Download
} from "lucide-react";

export default function DoctorPortal() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") as "patients" | "diagnostics" | "ai_biomarkers" | "prescriptions" | null;
  const [activeTab, setActiveTab] = useState<"patients" | "diagnostics" | "ai_biomarkers" | "prescriptions">(
    tabParam && ["patients", "diagnostics", "ai_biomarkers", "prescriptions"].includes(tabParam) ? tabParam : "patients"
  );

  useEffect(() => {
    if (tabParam && ["patients", "diagnostics", "ai_biomarkers", "prescriptions"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");

  // Real DB-backed patient roster
  const [patients, setPatients] = useState<any[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [patientsError, setPatientsError] = useState<string | null>(null);

  // Real DB-backed prescriptions
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [rxLoading, setRxLoading] = useState(false);

  // New prescription form state
  const [newRxPatient, setNewRxPatient] = useState("");
  const [newRxMed, setNewRxMed] = useState("");
  const [newRxDosage, setNewRxDosage] = useState("");
  const [newRxFreq, setNewRxFreq] = useState("");
  const [rxSuccess, setRxSuccess] = useState(false);
  const [rxSaving, setRxSaving] = useState(false);

  // Add patient form
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientCondition, setNewPatientCondition] = useState("");
  const [addingPatient, setAddingPatient] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);

  // Load patients from real API
  useEffect(() => {
    setPatientsLoading(true);
    api.get("/api/clinical/patients")
      .then((r) => {
        setPatients(r.data || []);
        if (r.data?.length > 0) setSelectedPatientId(String(r.data[0].id));
      })
      .catch(() => setPatientsError("Could not load patient records from server."))
      .finally(() => setPatientsLoading(false));
  }, []);

  // Load prescriptions when tab is active
  useEffect(() => {
    if (activeTab !== "prescriptions") return;
    setRxLoading(true);
    // Load prescriptions for each patient
    if (patients.length === 0) { setRxLoading(false); return; }
    Promise.all(
      patients.map((p) =>
        api.get(`/api/clinical/patients/${p.id}/prescriptions`)
          .then((r) => r.data || [])
          .catch(() => [])
      )
    ).then((results) => {
      setPrescriptions(results.flat());
    }).finally(() => setRxLoading(false));
  }, [activeTab, patients]);

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim()) return;
    setAddingPatient(true);
    try {
      const res = await api.post("/api/clinical/patients", {
        display_name: newPatientName,
        condition: newPatientCondition,
        risk_level: "low",
        status: "Stable",
      });
      setPatients((prev) => [res.data, ...prev]);
      setNewPatientName("");
      setNewPatientCondition("");
      setShowAddPatient(false);
    } catch (err) {
      console.error("Failed to add patient", err);
    } finally {
      setAddingPatient(false);
    }
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRxMed || !newRxDosage || !newRxPatient) return;
    setRxSaving(true);
    try {
      const res = await api.post(`/api/clinical/patients/${newRxPatient}/prescriptions`, {
        medication: newRxMed,
        dosage: newRxDosage,
        frequency: newRxFreq || "As directed by neurologist",
        instructions: "",
        status: "Active",
      });
      setPrescriptions((prev) => [res.data, ...prev]);
      setNewRxMed("");
      setNewRxDosage("");
      setNewRxFreq("");
      setRxSuccess(true);
      setTimeout(() => setRxSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to create prescription", err);
    } finally {
      setRxSaving(false);
    }
  };

  // ProtectedRoute already blocks unauthorized roles — no guard needed here.

  const downloadPatientReport = async (patientId: number) => {
    setPdfDownloading(true);
    try {
      const response = await api.get(`/api/clinical/patients/${patientId}/report-pdf`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `neuromind_report_patient_${patientId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.response?.data?.detail ?? 'Failed to generate report. Ensure you are the assigned physician.');
    } finally {
      setPdfDownloading(false);
    }
  };

  const selectedPatient = patients.find((p) => String(p.id) === selectedPatientId) || patients[0];

  const filteredPatients = patients.filter(
    (p) =>
      p.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.condition?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(p.id).includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-4 md:p-8 relative">
      {/* Top Banner & Header */}
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-6 border border-purple-500/20">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-xl shadow-purple-950/50">
              <Stethoscope size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-white">Doctor Clinical Suite</h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                  Doctor Exclusive
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Welcome, <b>{user?.full_name || "Dr. Sarah Jenkins, MD"}</b> — Neurology & Clinical Diagnostics Dept.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/patient" className="btn-ghost text-xs py-2 px-3.5 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/10">
              View Patient Portal →
            </Link>
            <Link to="/dashboard" className="btn-primary text-xs py-2 px-3.5">
              Research Lab (40 Modules)
            </Link>
          </div>
        </div>

        {/* Clinical Metrics Ticker */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-card p-4 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">Active Patients</span>
              <Users size={16} className="text-purple-400" />
            </div>
            <p className="text-2xl font-bold text-white">{patients.length}</p>
            <p className="text-[11px] text-emerald-400 mt-0.5">+2 assigned this week</p>
          </div>

          <div className="glass-card p-4 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">High Seizure Risk</span>
              <AlertTriangle size={16} className="text-rose-400" />
            </div>
            <p className="text-2xl font-bold text-rose-400">1 Patient</p>
            <p className="text-[11px] text-rose-300 mt-0.5">Eleanor Vance (68% Spike Alert)</p>
          </div>

          <div className="glass-card p-4 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">EEG Recordings</span>
              <Activity size={16} className="text-cyan-400" />
            </div>
            <p className="text-2xl font-bold text-cyan-400">28 Telemetries</p>
            <p className="text-[11px] text-slate-400 mt-0.5">32-Channel 256Hz synchronized</p>
          </div>

          <div className="glass-card p-4 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs font-semibold">Active Prescriptions</span>
              <FileText size={16} className="text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-emerald-400">{prescriptions.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Digital signatures verified</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
          {[
            { id: "patients", label: "Patient Roster & Records", icon: Users },
            { id: "diagnostics", label: "Clinical EEG / ECG Diagnostics", icon: Activity },
            { id: "ai_biomarkers", label: "AI Pathology & Biomarkers", icon: Sparkles },
            { id: "prescriptions", label: "Prescriptions & Clinical Orders", icon: FileText }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-900/40"
                  : "bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <tab.icon size={15} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: PATIENTS DIRECTORY */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "patients" && (
          <div className="grid lg:grid-cols-12 gap-6 animate-fade-in">
            {/* Patients List */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name, patient ID, condition..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="input-glass pl-11 py-2 text-xs"
                  />
                </div>
                <button className="btn-ghost py-2 px-3 text-xs flex items-center gap-1.5">
                  <Filter size={14} /> Filter
                </button>
                <button
                  onClick={() => setShowAddPatient(true)}
                  className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5"
                >
                  <PlusCircle size={14} /> Add Patient
                </button>
              </div>

              {/* Add Patient Modal */}
              {showAddPatient && (
                <div className="glass-card p-4 border border-purple-500/40 bg-purple-950/20 space-y-3">
                  <h4 className="text-sm font-bold text-purple-300">Add New Patient to Roster</h4>
                  <form onSubmit={handleAddPatient} className="space-y-2">
                    <input
                      type="text"
                      placeholder="Patient full name *"
                      value={newPatientName}
                      onChange={(e) => setNewPatientName(e.target.value)}
                      required
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                    <input
                      type="text"
                      placeholder="Primary condition / diagnosis"
                      value={newPatientCondition}
                      onChange={(e) => setNewPatientCondition(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                    <div className="flex gap-2">
                      <button type="submit" disabled={addingPatient}
                        className="btn-primary text-xs py-2 px-4 flex items-center gap-2 disabled:opacity-50">
                        {addingPatient ? "Adding…" : "Add Patient"}
                      </button>
                      <button type="button" onClick={() => setShowAddPatient(false)}
                        className="btn-ghost text-xs py-2 px-4">Cancel</button>
                    </div>
                  </form>
                </div>
              )}

              <div className="space-y-2.5">
                {patientsLoading && (
                  <div className="text-xs text-slate-400 animate-pulse py-4">Loading patient records from database…</div>
                )}
                {patientsError && (
                  <div className="text-xs text-amber-400 bg-amber-500/10 rounded-lg p-3 border border-amber-500/20">{patientsError}</div>
                )}
                {!patientsLoading && filteredPatients.length === 0 && (
                  <div className="glass-card p-6 border border-dashed border-slate-700 text-center space-y-3">
                    <Users size={24} className="text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-400">No patients in your clinical roster yet.</p>
                    <button
                      onClick={() => setShowAddPatient(true)}
                      className="btn-primary text-xs py-2 px-4 mx-auto flex items-center gap-2"
                    >
                      <PlusCircle size={13} /> Add First Patient
                    </button>
                  </div>
                )}
                {filteredPatients.map((p) => {
                  const name = p.display_name || p.name || "Unknown";
                  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2);
                  const pid = String(p.id);
                  const risk = p.risk_level || p.risk || "low";
                  const status = p.status || "Stable";
                  const condition = p.condition || "—";
                  const lastEeg = p.last_eeg || p.lastEeg || "No recording";
                  const seizureRisk = p.seizure_risk || p.seizureRisk || "—";
                  return (
                    <div
                      key={pid}
                      onClick={() => setSelectedPatientId(pid)}
                      className={`glass-card p-4 border cursor-pointer transition-all ${
                        selectedPatientId === pid
                          ? "border-purple-500 bg-purple-950/20 shadow-lg shadow-purple-950/40"
                          : "border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 grid place-items-center font-bold text-sm text-purple-300">
                            {initials}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-white">{name}</h4>
                              <span className="text-[10px] font-mono text-slate-400">(#{pid})</span>
                            </div>
                            <p className="text-xs text-slate-300 mt-0.5">{condition}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">Last EEG: {lastEeg}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            risk === "high" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" :
                            risk === "medium" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
                            "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          }`}>
                            {status}
                          </span>
                          {seizureRisk !== "—" && (
                            <p className="text-[11px] font-mono text-purple-300 mt-1">Seizure Risk: {seizureRisk}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selected Patient Clinical Summary Card */}
            <div className="lg:col-span-5">
              {selectedPatient ? (
              <div className="glass-card p-6 border border-purple-500/30 sticky top-20 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div>
                    <span className="text-[10px] font-mono text-purple-400 uppercase font-semibold">Selected Case File</span>
                    <h3 className="text-lg font-bold text-white">{selectedPatient.display_name || selectedPatient.name}</h3>
                    <p className="text-xs text-slate-400">ID: #{selectedPatient.id} • Age: {selectedPatient.age || "—"}</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 grid place-items-center text-purple-300 font-bold">
                    {(selectedPatient.display_name || selectedPatient.name || "?")[0]}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <p className="text-[10px] text-slate-400">Primary Diagnosis</p>
                    <p className="text-xs font-bold text-white mt-0.5">{selectedPatient.condition || "—"}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <p className="text-[10px] text-slate-400">Resting Heart Rate</p>
                    <p className="text-xs font-bold text-cyan-400 mt-0.5">{selectedPatient.heart_rate || selectedPatient.heartRate || "—"}</p>
                  </div>
                </div>

                {(selectedPatient.doctorNotes || selectedPatient.condition) && (
                  <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-1.5">
                    <p className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                      <Sparkles size={14} /> AI Diagnostic Summary
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {selectedPatient.doctorNotes || `Patient presents with: ${selectedPatient.condition}. Risk level: ${selectedPatient.risk_level || selectedPatient.risk || "low"}.`}
                    </p>
                  </div>
                )}

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => setActiveTab("diagnostics")}
                    className="btn-primary w-full text-xs py-2.5 flex items-center justify-center gap-2"
                  >
                    <Activity size={15} /> Launch Real-Time EEG Telemetry
                  </button>
                  <button
                    onClick={() => {
                      setNewRxPatient(String(selectedPatient.id));
                      setActiveTab("prescriptions");
                    }}
                    className="btn-ghost w-full text-xs py-2.5 flex items-center justify-center gap-2"
                  >
                    <PlusCircle size={15} /> Write Digital Prescription
                  </button>
                  <button
                    onClick={() => downloadPatientReport(selectedPatient.id)}
                    disabled={pdfDownloading}
                    className="w-full text-xs py-2.5 flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 transition-colors disabled:opacity-50"
                  >
                    {pdfDownloading ? (
                      <><span className="animate-spin">⟳</span> Generating Report…</>
                    ) : (
                      <><Download size={15} /> Download Clinical Report PDF</>
                    )}
                  </button>
                </div>
              </div>
              ) : (
                <div className="glass-card p-6 border border-slate-700 text-center text-slate-500 text-sm">
                  Select a patient from the roster to view their case file.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: CLINICAL EEG / ECG DIAGNOSTICS */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "diagnostics" && (
          <div className="space-y-6 animate-fade-in">
            <div className="glass-card p-6 border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <h3 className="font-bold text-base text-white">Multi-Lead EEG & ECG Telemetry</h3>
                  <p className="text-xs text-slate-400">Active Subject: <b className="text-purple-300">{selectedPatient?.display_name || selectedPatient?.name} (#{selectedPatient?.id})</b></p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/30 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" /> Live Signal Feed
                  </span>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5"
                  >
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Multi-Channel Waveforms Simulation */}
              <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs">
                {[
                  { lead: "Fp1 - F7 (Frontal Left)", color: "#00D4FF", status: "Nominal", amp: 14 },
                  { lead: "C3 - Cz (Central Motor)", color: "#A855F7", status: selectedPatient.risk === "high" ? "Spike Discharges Detected" : "Normal", amp: selectedPatient.risk === "high" ? 38 : 16 },
                  { lead: "P3 - Pz (Parietal)", color: "#3B82F6", status: "Nominal", amp: 18 },
                  { lead: "O1 - O2 (Occipital Alpha)", color: "#34D399", status: "Synchronized", amp: 22 },
                  { lead: "ECG Lead II (Cardio Vitals)", color: "#F43F5E", status: `${selectedPatient.heartRate} Regular`, amp: 28 }
                ].map((ch, i) => (
                  <div key={i} className="space-y-1 border-b border-slate-900 pb-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-300">{ch.lead}</span>
                      <span className={ch.status.includes("Spike") ? "text-rose-400 font-bold" : "text-slate-400"}>
                        {ch.status}
                      </span>
                    </div>
                    {/* Animated SVG Wave Strip */}
                    <div className="h-10 w-full overflow-hidden relative rounded bg-slate-900/60 border border-slate-800/60">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 500 40">
                        <path
                          d={`M 0 20 Q 25 ${20 - ch.amp} 50 20 T 100 20 T 150 ${20 + (i === 1 && selectedPatient.risk === "high" ? 18 : 6)} T 200 20 T 250 ${20 - ch.amp} T 300 20 T 350 ${20 + ch.amp} T 400 20 T 450 ${20 - ch.amp / 2} T 500 20`}
                          fill="none"
                          stroke={ch.color}
                          strokeWidth="2"
                        />
                      </svg>
                    </div>
                  </div>
                ))}
              </div>

              {/* Spectral Decomposition Summary */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2">
                {[
                  { band: "Delta (0.5-4 Hz)", val: "38.2%", status: "High (Sleep)" },
                  { band: "Theta (4-8 Hz)", val: "22.5%", status: "Normal" },
                  { band: "Alpha (8-12 Hz)", val: "28.4%", status: "Normal" },
                  { band: "Beta (12-30 Hz)", val: "9.1%", status: "Low" },
                  { band: "Gamma (30+ Hz)", val: "1.8%", status: "Normal" }
                ].map((b, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
                    <p className="text-[10px] text-slate-400">{b.band}</p>
                    <p className="text-base font-bold text-cyan-400 mt-0.5">{b.val}</p>
                    <span className="text-[9px] text-slate-500 uppercase">{b.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: AI BIOMARKERS & PATHOLOGY */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "ai_biomarkers" && (
          <div className="grid md:grid-cols-3 gap-6 animate-fade-in">
            <div className="glass-card p-6 border border-slate-800 space-y-4 text-center">
              <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400 inline-block mb-1">
                <Brain size={28} />
              </div>
              <h4 className="font-bold text-base text-white">Paroxysmal Seizure Index</h4>
              <p className="text-xs text-slate-400">Deep learning temporal lobe pattern match</p>
              
              <div className="py-4">
                <div className="text-4xl font-extrabold text-purple-400">{selectedPatient.seizureRisk}</div>
                <p className="text-xs text-slate-400 mt-1">Calculated Likelihood</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 text-left text-xs text-slate-300">
                <span className="font-semibold text-purple-300 block mb-1">AI Recommendation:</span>
                Recommended 24-hr video-EEG telemetry to capture potential nocturnal focal onset.
              </div>
            </div>

            <div className="glass-card p-6 border border-slate-800 space-y-4 text-center">
              <div className="p-3 rounded-2xl bg-cyan-500/10 text-cyan-400 inline-block mb-1">
                <Activity size={28} />
              </div>
              <h4 className="font-bold text-base text-white">Cortical Coherence Score</h4>
              <p className="text-xs text-slate-400">Cross-hemispheric synaptic phase coupling</p>

              <div className="py-4">
                <div className="text-4xl font-extrabold text-cyan-400">89.2%</div>
                <p className="text-xs text-emerald-400 mt-1">Optimal Inter-hemispheric Sync</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 text-left text-xs text-slate-300">
                <span className="font-semibold text-cyan-300 block mb-1">AI Recommendation:</span>
                Frontal-parietal connectivity remains well-preserved. Continue standard cognitive regimen.
              </div>
            </div>

            <div className="glass-card p-6 border border-slate-800 space-y-4 text-center">
              <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 inline-block mb-1">
                <Clock size={28} />
              </div>
              <h4 className="font-bold text-base text-white">Sleep Staging & Apnea Risk</h4>
              <p className="text-xs text-slate-400">Polysomnography AI scoring breakdown</p>

              <div className="py-4">
                <div className="text-4xl font-extrabold text-emerald-400">14.2 AHI</div>
                <p className="text-xs text-amber-300 mt-1">Mild-to-Moderate Sleep Disturbance</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 text-left text-xs text-slate-300">
                <span className="font-semibold text-emerald-300 block mb-1">AI Recommendation:</span>
                Frequent transitions to Stage N1 with desaturations during REM epoch 4. CPAP evaluation indicated.
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 4: PRESCRIPTIONS & CLINICAL ORDERS */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "prescriptions" && (
          <div className="grid lg:grid-cols-12 gap-6 animate-fade-in">
            {/* Create Prescription Form */}
            <div className="lg:col-span-5 glass-card p-6 border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <FileText size={18} className="text-purple-400" />
                <h3 className="font-bold text-base text-white">Issue Digital Prescription</h3>
              </div>

              <form onSubmit={handleCreatePrescription} className="space-y-4">
                <div>
                  <label className="text-xs text-slate-300 block mb-1 font-medium">Select Patient</label>
                  <select
                    value={newRxPatient}
                    onChange={(e) => setNewRxPatient(e.target.value)}
                    className="input-glass text-xs"
                  >
                    {patients.map(p => (
                      <option key={p.id} value={String(p.id)} className="bg-slate-900">
                        {p.display_name || p.name} (#{p.id}) — {p.condition || ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-300 block mb-1 font-medium">Medication / Therapy</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Levetiracetam, Lamotrigine, Alpha Wave Entrainment"
                    value={newRxMed}
                    onChange={(e) => setNewRxMed(e.target.value)}
                    className="input-glass text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-300 block mb-1 font-medium">Dosage</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 500 mg / 20 mins"
                      value={newRxDosage}
                      onChange={(e) => setNewRxDosage(e.target.value)}
                      className="input-glass text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 block mb-1 font-medium">Frequency</label>
                    <input
                      type="text"
                      placeholder="e.g. Twice daily"
                      value={newRxFreq}
                      onChange={(e) => setNewRxFreq(e.target.value)}
                      className="input-glass text-xs"
                    />
                  </div>
                </div>

                {rxSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 size={16} /> Prescription issued & synced to Patient Hub!
                  </div>
                )}

                <button type="submit" disabled={rxSaving} className="btn-primary w-full text-xs py-3 disabled:opacity-50">
                  {rxSaving ? "Saving…" : "Sign & Issue Prescription"}
                </button>
              </form>
            </div>

            {/* Issued Prescriptions History */}
            <div className="lg:col-span-7 space-y-3">
              <h3 className="font-bold text-sm text-slate-300">Active Prescriptions & Treatment Directives</h3>
              {rxLoading && <div className="text-xs text-slate-400 animate-pulse">Loading prescriptions…</div>}
              <div className="space-y-3">
                {prescriptions.length === 0 && !rxLoading ? (
                  <div className="glass-card p-5 border border-dashed border-slate-700 text-center text-sm text-slate-500">
                    No prescriptions issued yet. Use the form to issue a digital prescription.
                  </div>
                ) : (
                  prescriptions.map((rx) => {
                    const patientForRx = patients.find(p => String(p.id) === String(rx.patient_id));
                    const patientLabel = patientForRx
                      ? (patientForRx.display_name || patientForRx.name)
                      : (rx.patient || `Patient #${rx.patient_id}`);
                    return (
                      <div key={rx.id} className="glass-card p-4 border border-slate-800 flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-purple-400">#{rx.id}</span>
                            <span className="text-xs font-semibold text-white">{patientLabel}</span>
                          </div>
                          <p className="text-sm font-bold text-cyan-300 mt-1">{rx.medication} — {rx.dosage}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{rx.frequency || rx.instructions}</p>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Issued: {rx.created_at ? new Date(rx.created_at).toLocaleDateString() : rx.date} • Signed by {user?.full_name || "Dr."}
                          </p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          rx.status === "Active"
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                            : "bg-slate-500/20 text-slate-400 border-slate-500/30"
                        }`}>
                          {rx.status}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
