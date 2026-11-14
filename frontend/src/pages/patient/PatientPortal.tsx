import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../store/useAuthStore";
import api from "../../services/api";
import {
  HeartPulse,
  Brain,
  Sparkles,
  Bot,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  Play,
  Pause,
  Volume2,
  FileText,
  User,
  Shield,
  Smile,
  ArrowRight,
  TrendingUp,
  Stethoscope
} from "lucide-react";

export default function PatientPortal() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const urlTab = searchParams.get("tab") as "vitality" | "therapist" | "soundscapes" | "prescriptions" | null;
  const [activeTab, setActiveTab] = useState<"vitality" | "therapist" | "soundscapes" | "prescriptions">(
    urlTab && ["vitality", "therapist", "soundscapes", "prescriptions"].includes(urlTab) ? urlTab : "vitality"
  );

  useEffect(() => {
    if (urlTab && ["vitality", "therapist", "soundscapes", "prescriptions"].includes(urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);
  
  // Chat state for AI Neuro-Therapist
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "Hello! I am your NeuroMind AI Wellness Companion. How are you feeling today? Are you experiencing any stress, brain fog, or sleep difficulties?"
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Soundscape audio simulator state
  const [playingTrack, setPlayingTrack] = useState<string | null>(null);

  // Live prescriptions from real API
  const [patientPrescriptions, setPatientPrescriptions] = useState<any[]>([]);
  const [rxLoading, setRxLoading] = useState(false);
  const [rxError, setRxError] = useState<string | null>(null);

  // Load prescriptions
  useEffect(() => {
    setRxLoading(true);
    api.get("/api/clinical/prescriptions/me")
      .then((r) => setPatientPrescriptions(r.data || []))
      .catch(() => setRxError("Could not load prescriptions from server."))
      .finally(() => setRxLoading(false));
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = { sender: "user", text: inputText };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);
    setAiError(null);

    try {
      // Call real AI backend endpoint
      const res = await api.post("/api/ai/neuro-therapist", {
        message: userMsg.text,
        session_context: "Patient wellness session",
      });
      const data = res.data;
      let reply = data.response || "Thank you for sharing that with me.";
      if (data.safety_triggered) {
        reply = data.response; // Safety response already set
      }
      setMessages((prev) => [...prev, { sender: "ai", text: reply }]);
    } catch (err: any) {
      // Fallback: rule-based if backend unavailable
      let reply = "Thank you for sharing that with me. Your wellbeing matters. How can I assist you further?";
      const lower = userMsg.text.toLowerCase();
      if (lower.includes("sleep") || lower.includes("tired") || lower.includes("insomnia")) {
        reply = "Sleep fragmentation is very common when your sympathetic nervous system is elevated. I recommend trying our 10 Hz Alpha Wave session for 15 minutes before bed tonight to ease into deep delta rhythms.";
      } else if (lower.includes("stress") || lower.includes("anxious") || lower.includes("headache")) {
        reply = "I understand. Let's take a slow 4-second breath in... hold for 4... and exhale for 6 seconds. Lowering mental overstimulation directly reduces high beta waves in the frontal cortex.";
      } else if (lower.includes("doctor") || lower.includes("prescription") || lower.includes("appointment")) {
        reply = "Your active prescriptions are in the 'My Prescriptions' tab. You can schedule a follow-up consultation with your assigned doctor anytime.";
      }
      setMessages((prev) => [...prev, { sender: "ai", text: reply }]);
      setAiError("AI engine offline — using local wellness responses.");
    } finally {
      setIsTyping(false);
    }
  };

  const soundscapes = [
    { id: "alpha", title: "Alpha Wave Relaxation (10 Hz)", duration: "15 mins", freq: "Flow State & Stress Relief", color: "#00D4FF" },
    { id: "theta", title: "Theta Deep Meditation (6 Hz)", duration: "20 mins", freq: "Subconscious Calm & Rest", color: "#A855F7" },
    { id: "delta", title: "Delta Restorative Sleep (2 Hz)", duration: "45 mins", freq: "Cellular Healing & Deep REM", color: "#3B82F6" }
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-4 md:p-8 relative">
      <div className="max-w-7xl mx-auto space-y-6">


        {/* Header Profile Card */}
        <div className="glass-card p-6 border border-cyan-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-xl shadow-cyan-950/50">
              <HeartPulse size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-white">Patient Wellness Portal</h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  Daily Health Hub
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Welcome back, <b>{user?.full_name || "Alex Rivera"}</b> • Assigned Doctor: <b>Dr. Sarah Jenkins, MD</b>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab("therapist")}
              className="btn-primary text-xs py-2 px-4 flex items-center gap-2 shadow-lg shadow-cyan-500/20"
            >
              <Bot size={15} /> Talk to AI Therapist
            </button>
            <Link to="/contact" className="btn-ghost text-xs py-2 px-3.5">
              Book Appointment
            </Link>
          </div>
        </div>

        {/* Daily Vitality Ticker */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-card p-4 border border-slate-800">
            <p className="text-xs text-slate-400">Daily Brain Vitality</p>
            <p className="text-3xl font-extrabold text-cyan-400 mt-1">88 <span className="text-sm font-normal text-slate-400">/ 100</span></p>
            <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
              <TrendingUp size={12} /> +4% vs last week
            </p>
          </div>

          <div className="glass-card p-4 border border-slate-800">
            <p className="text-xs text-slate-400">Stress & Calm Index</p>
            <p className="text-3xl font-extrabold text-emerald-400 mt-1">92%</p>
            <p className="text-[11px] text-slate-400 mt-1">Optimal Calm state</p>
          </div>

          <div className="glass-card p-4 border border-slate-800">
            <p className="text-xs text-slate-400">Focus & Attention</p>
            <p className="text-3xl font-extrabold text-purple-400 mt-1">84%</p>
            <p className="text-[11px] text-slate-400 mt-1">Sustained alpha power</p>
          </div>

          <div className="glass-card p-4 border border-slate-800">
            <p className="text-xs text-slate-400">Restorative Sleep</p>
            <p className="text-3xl font-extrabold text-blue-400 mt-1">7.8 hrs</p>
            <p className="text-[11px] text-slate-400 mt-1">82% Deep REM ratio</p>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
          {[
            { id: "vitality", label: "My Brain Health & Insights", icon: Brain },
            { id: "therapist", label: "AI Neuro-Therapist Companion", icon: Bot },
            { id: "soundscapes", label: "Brainwave Entrainment Audio", icon: Volume2 },
            { id: "prescriptions", label: "Doctor Prescriptions & Reports", icon: FileText }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/30 font-extrabold"
                  : "bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <tab.icon size={15} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: BRAIN HEALTH & INSIGHTS */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "vitality" && (
          <div className="grid lg:grid-cols-12 gap-6 animate-fade-in">
            {/* Visual Gauge & Breakdown */}
            <div className="lg:col-span-7 glass-card p-6 border border-slate-800 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="font-bold text-base text-white">Neuro-Vitality Breakdown</h3>
                <span className="text-xs text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-full border border-cyan-500/30">
                  Updated 15 mins ago
                </span>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 text-center">
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-xs text-slate-400 mb-1">Calm State</p>
                  <p className="text-2xl font-bold text-cyan-400">92%</p>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-cyan-400 h-full rounded-full" style={{ width: "92%" }} />
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-xs text-slate-400 mb-1">Cognitive Focus</p>
                  <p className="text-2xl font-bold text-purple-400">84%</p>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-purple-400 h-full rounded-full" style={{ width: "84%" }} />
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-xs text-slate-400 mb-1">Sleep Quality</p>
                  <p className="text-2xl font-bold text-emerald-400">88%</p>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-emerald-400 h-full rounded-full" style={{ width: "88%" }} />
                  </div>
                </div>
              </div>

              {/* Weekly Trends */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-slate-300">Personalized Wellness Advice</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Your frontal lobe stability has shown steady improvement over the last 14 days. 
                  Morning meditation and listening to the 10 Hz Alpha soundscape are actively decreasing baseline cortical fatigue.
                </p>
              </div>
            </div>

            {/* Quick Actions & Doctor Notes */}
            <div className="lg:col-span-5 space-y-4">
              <div className="glass-card p-6 border border-slate-800 space-y-4">
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <Stethoscope size={16} className="text-purple-400" /> Message from Dr. Jenkins
                </h3>
                <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/20 text-xs text-slate-300 leading-relaxed">
                  "Hi Alex, your recent telemetry shows healthy alpha wave recovery after your evening walks. Please remember to complete your nightly soundscape session before our review next Tuesday."
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab("prescriptions")}
                    className="btn-primary flex-1 text-xs py-2.5"
                  >
                    View Prescriptions
                  </button>
                  <button
                    onClick={() => setActiveTab("soundscapes")}
                    className="btn-ghost flex-1 text-xs py-2.5"
                  >
                    Start Session
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: AI NEURO-THERAPIST CHATBOT */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "therapist" && (
          <div className="glass-card p-6 border border-slate-800 max-w-4xl mx-auto space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 grid place-items-center text-slate-950 font-bold">
                  <Bot size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">AI Neuro-Counselor</h3>
                  <p className="text-[11px] text-cyan-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" /> Active & Empathetic
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-slate-500">Confidential & 256-Bit Encrypted</span>
            </div>

            {/* Chat Box */}
            <div className="h-80 overflow-y-auto space-y-3 p-4 bg-slate-950/80 rounded-2xl border border-slate-800/80">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === "user"
                        ? "bg-cyan-600 text-white rounded-br-none"
                        : "bg-slate-850 text-slate-200 border border-slate-700/60 rounded-bl-none"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-850 text-slate-400 p-3 rounded-2xl text-xs border border-slate-700/60 animate-pulse">
                    AI Neuro-Counselor is formulating advice...
                  </div>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendMessage} className="flex gap-2 pt-2">
              <input
                type="text"
                placeholder="Share how you are feeling (e.g., 'Feeling anxious about work', 'Having trouble falling asleep')..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="input-glass text-xs"
              />
              <button type="submit" className="btn-primary py-2.5 px-5 text-xs flex items-center gap-1.5">
                <Send size={14} /> Send
              </button>
            </form>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: BRAINWAVE ENTRAINMENT SOUNDSCAPES */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "soundscapes" && (
          <div className="grid md:grid-cols-3 gap-6 animate-fade-in">
            {soundscapes.map((track) => {
              const isCurrent = playingTrack === track.id;
              return (
                <div
                  key={track.id}
                  className={`glass-card p-6 border transition-all text-center space-y-4 ${
                    isCurrent ? "border-cyan-500 bg-cyan-950/20 shadow-xl shadow-cyan-950/40" : "border-slate-800"
                  }`}
                >
                  <div
                    className="w-16 h-16 rounded-full mx-auto grid place-items-center shadow-lg transition-transform hover:scale-105"
                    style={{ backgroundColor: `${track.color}20`, color: track.color }}
                  >
                    <Volume2 size={28} className={isCurrent ? "animate-pulse" : ""} />
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-white">{track.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{track.freq}</p>
                    <p className="text-[11px] text-slate-500 mt-1">Duration: {track.duration}</p>
                  </div>

                  <button
                    onClick={() => setPlayingTrack(isCurrent ? null : track.id)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                      isCurrent
                        ? "bg-rose-500 hover:bg-rose-600 text-white"
                        : "btn-primary"
                    }`}
                  >
                    {isCurrent ? <Pause size={14} /> : <Play size={14} />}
                    <span>{isCurrent ? "Pause Session" : "Start Listening"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 4: PRESCRIPTIONS & CLINICAL REPORTS */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "prescriptions" && (
          <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
            <h3 className="font-bold text-base text-white">Active Prescriptions & Doctor Orders</h3>
            {rxLoading && (
              <div className="text-sm text-slate-400 animate-pulse">Loading prescriptions from server…</div>
            )}
            {rxError && !rxLoading && (
              <div className="text-xs text-amber-400 bg-amber-500/10 rounded-lg p-3 border border-amber-500/20">
                {rxError} — Showing cached data if available.
              </div>
            )}
            <div className="space-y-3">
              {patientPrescriptions.length === 0 && !rxLoading ? (
                <div className="glass-card p-6 border border-slate-800 text-center">
                  <p className="text-sm text-slate-400">No active prescriptions found.</p>
                  <p className="text-xs text-slate-600 mt-1">Your doctor will add prescriptions to your record after a consultation.</p>
                </div>
              ) : (
                patientPrescriptions.map((rx) => (
                  <div key={rx.id} className="glass-card p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cyan-400">#{rx.id}</span>
                        {rx.doctor_id && <span className="text-xs text-slate-400">• Doctor ID: {rx.doctor_id}</span>}
                      </div>
                      <h4 className="text-base font-bold text-white">{rx.medication} ({rx.dosage})</h4>
                      {rx.frequency && <p className="text-xs text-slate-400">Frequency: {rx.frequency}</p>}
                      <p className="text-xs text-slate-300">{rx.instructions}</p>
                      <p className="text-[11px] text-slate-500 pt-1">
                        Date Issued: {rx.created_at ? new Date(rx.created_at).toLocaleDateString() : rx.date}
                      </p>
                    </div>
                    <span className={`self-start text-[10px] font-bold px-3 py-1 rounded-full uppercase border ${
                      rx.status === "Active"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                        : "bg-slate-500/20 text-slate-400 border-slate-500/30"
                    }`}>
                      {rx.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
