import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo, LogoMark } from "../components/Logo";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import GoogleAuthModal from "../components/auth/GoogleAuthModal";
import { useAuth } from "../store/useAuthStore";
import {
  ArrowRight,
  Sparkles,
  Stethoscope,
  HeartPulse,
  Brain,
  Activity,
  ShieldCheck,
  Zap,
  BarChart3,
  Waves,
  Play,
  Cpu,
  Lock,
  CheckCircle2,
  Users,
  Layers,
  ChevronRight,
  TrendingUp,
  FlaskConical,
  Shield
} from "lucide-react";

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [googleModalRole, setGoogleModalRole] = useState("doctor");
  const [activeBand, setActiveBand] = useState<"alpha" | "beta" | "theta" | "delta" | "gamma">("alpha");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const eegCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // -------------------------------------------------------------
  // Interactive Neural Particle Network (Hero Canvas)
  // -------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
    }> = [];

    const numParticles = Math.min(Math.floor(width / 22), 65);
    const colors = ["#00D4FF", "#3B82F6", "#8B5CF6", "#6366F1"];

    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        radius: Math.random() * 2 + 1.2,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    let mouseX = width / 2;
    let mouseY = height / 2;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    window.addEventListener("mousemove", handleMouseMove);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw particle connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(0, 212, 255, ${0.18 * (1 - dist / 130)})`;
            ctx.lineWidth = 0.8;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw and update particles
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        // Subtle mouse pull
        const mdx = mouseX - p.x;
        const mdy = mouseY - p.y;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 140) {
          p.x += (mdx / mdist) * 0.4;
          p.y += (mdy / mdist) * 0.4;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // -------------------------------------------------------------
  // Live EEG Oscilloscope Waveform Simulator
  // -------------------------------------------------------------
  useEffect(() => {
    const canvas = eegCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const renderEEG = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Wave calculation based on frequency band
      let freq = 10;
      let amp = 28;
      let color = "#00D4FF";

      if (activeBand === "delta") { freq = 2.5; amp = 42; color = "#818CF8"; }
      else if (activeBand === "theta") { freq = 6; amp = 34; color = "#A78BFA"; }
      else if (activeBand === "alpha") { freq = 10; amp = 26; color = "#00D4FF"; }
      else if (activeBand === "beta") { freq = 20; amp = 18; color = "#34D399"; }
      else if (activeBand === "gamma") { freq = 38; amp = 12; color = "#F472B6"; }

      // Draw Waveform
      ctx.beginPath();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;

      const midY = h / 2;
      for (let x = 0; x < w; x++) {
        const val =
          Math.sin((x * 0.035 * freq) / 10 + t) * amp +
          Math.sin((x * 0.08) + t * 1.5) * (amp * 0.25) +
          (Math.random() - 0.5) * 3;
        if (x === 0) ctx.moveTo(x, midY + val);
        else ctx.lineTo(x, midY + val);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      t += 0.08;
      animId = requestAnimationFrame(renderEEG);
    };

    renderEEG();
    return () => cancelAnimationFrame(animId);
  }, [activeBand]);

  const openGoogleLogin = (role: string) => {
    setGoogleModalRole(role);
    setIsGoogleModalOpen(true);
  };

  const role = (user?.role || "").toLowerCase();
  const userHome =
    role === "doctor"
      ? "/doctor"
      : role === "patient"
      ? "/patient"
      : role === "admin"
      ? "/admin"
      : "/research/dashboard";

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white selection:bg-cyan-500 selection:text-black relative overflow-x-hidden">
      {/* Background Interactive Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0 opacity-70"
      />

      <Navbar />

      {/* ------------------------------------------------------------- */}
      {/* HERO SECTION */}
      {/* ------------------------------------------------------------- */}
      <section className="relative min-h-[92vh] flex items-center justify-center pt-28 pb-16 px-6 z-10">
        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Heading & Value Prop */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-7">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-cyan-500/30 text-cyan-400 text-xs font-semibold backdrop-blur-md shadow-lg shadow-cyan-950/40">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>Next-Gen Neural & Clinical Intelligence v2.5</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl xl:text-7xl font-extrabold tracking-tight leading-[1.1] text-white">
              The AI Mind Behind <br />
              <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-purple-400 bg-clip-text text-transparent">
                Clinical Diagnostics
              </span> <br />
              & Mental Vitality.
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-300/90 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
              Empowering neurologists with real-time EEG & ECG pathology analysis, while offering patients an intelligent, 
              private AI companion for daily brain health monitoring and personalized therapy.
            </p>

            {/* CTA Buttons — Smart Role & Auth Aware */}
            <div className="pt-2 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              {user ? (
                <Link
                  to={userHome}
                  className="btn-primary group px-7 py-3.5 text-base flex items-center justify-center gap-2.5 shadow-xl shadow-cyan-500/20"
                >
                  <Sparkles size={18} />
                  <span>Enter My Workspace ({role.toUpperCase()})</span>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-primary group px-7 py-3.5 text-base flex items-center justify-center gap-2.5 shadow-xl shadow-cyan-500/20"
                  >
                    <span>Sign In to Workspace</span>
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    to="/signup"
                    className="btn-ghost group px-7 py-3.5 text-base flex items-center justify-center gap-2.5 border-slate-700 bg-slate-900/60 hover:bg-slate-800/80"
                  >
                    <span>Create Patient Account</span>
                  </Link>
                </>
              )}
            </div>

            {/* Demo Quick Access */}
            {!user && (
              <div className="pt-3 flex items-center gap-3 justify-center lg:justify-start">
                <Link
                  to="/login"
                  className="text-xs text-slate-400 hover:text-cyan-400 inline-flex items-center gap-2 py-1.5 px-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition"
                >
                  <Lock size={13} className="text-cyan-400" />
                  <span>Explore 4 Role Demos (Doctor, Patient, Researcher, Admin)</span>
                  <span className="text-[10px] text-cyan-400 bg-cyan-500/10 px-1.5 py-0.2 rounded font-bold">Try Now</span>
                </Link>
              </div>
            )}

            {/* Trust Signals */}
            <div className="pt-4 flex flex-wrap items-center gap-6 justify-center lg:justify-start text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-300">
                <CheckCircle2 size={15} className="text-emerald-400" /> HIPAA & GDPR Compliant
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <ShieldCheck size={15} className="text-cyan-400" /> 256-Bit SSL Encrypted
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <Activity size={15} className="text-purple-400" /> Real-Time EDF/BDF Telemetry
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Brain & Live Waveform Monitor */}
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/30 to-cyan-500/30 rounded-3xl blur-2xl opacity-75" />

            <div className="relative glass-card p-6 border border-white/10 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <Brain size={22} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Live EEG Oscilloscope</h3>
                    <p className="text-[11px] text-slate-400">Real-time Spectral Decomposition</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Online
                </div>
              </div>

              {/* Oscilloscope Screen */}
              <div className="relative my-4 rounded-xl bg-slate-950 border border-slate-800 p-2 overflow-hidden shadow-inner">
                <canvas
                  ref={eegCanvasRef}
                  width={460}
                  height={150}
                  className="w-full h-[150px] block"
                />
                <div className="absolute top-2 right-2 text-[10px] font-mono text-cyan-400 bg-slate-900/80 px-2 py-0.5 rounded border border-cyan-500/30">
                  Band: <span className="uppercase font-bold">{activeBand}</span> | 256 Hz
                </div>
              </div>

              {/* Frequency Band Selector Buttons */}
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Select Frequency Wave</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {(["delta", "theta", "alpha", "beta", "gamma"] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => setActiveBand(b)}
                      className={`py-1.5 px-1 rounded-lg text-xs font-semibold uppercase transition-all ${
                        activeBand === b
                          ? "bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/30 scale-105"
                          : "bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Metric Stats */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-800 text-center">
                <div className="p-2 rounded-xl bg-slate-850 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Coherence</p>
                  <p className="text-base font-bold text-cyan-400">94.8%</p>
                </div>
                <div className="p-2 rounded-xl bg-slate-850 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Signal-to-Noise</p>
                  <p className="text-base font-bold text-purple-400">32.4 dB</p>
                </div>
                <div className="p-2 rounded-xl bg-slate-850 border border-slate-800">
                  <p className="text-[10px] text-slate-400">Latency</p>
                  <p className="text-base font-bold text-emerald-400">&lt; 14 ms</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* ROLE-BASED PORTALS SHOWCASE (Informational Overview) */}
      {/* ------------------------------------------------------------- */}
      <section className="py-20 px-6 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold tracking-widest uppercase text-cyan-400">Isolated Workspaces</span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white">
              Engineered For <span className="gradient-text">Clinicians</span> & <span className="gradient-text-alt">Patients</span>
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Strict role-based isolation separating high-precision clinical neurology from personal client wellness and research analytics.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* DOCTOR CLINICAL SUITE CARD */}
            <div className="glass-card p-8 border border-purple-500/20 hover:border-purple-500/50 transition-all duration-300 relative group overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 rounded-full blur-2xl group-hover:bg-purple-600/20 transition" />
              
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/40">
                  <Stethoscope size={26} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
                    Clinicians Only (Login Required)
                  </span>
                  <h3 className="text-2xl font-bold text-white mt-1">Doctor Clinical Suite</h3>
                </div>
              </div>

              <p className="text-slate-300 text-sm leading-relaxed mb-6">
                Advanced diagnostic workstation for neurologists and psychiatrists. Conduct deep multi-channel EEG & ECG evaluations with instant AI anomaly scoring.
              </p>

              <div className="space-y-3 mb-8">
                {[
                  "Patient Roster & Longitudinal Health Histories",
                  "AI Seizure Likelihood & Sleep Apnea Biomarkers",
                  "Digital Prescriptions & Diagnostic Reports Generator",
                  "Real-Time 32-Channel Waveform Telemetry"
                ].map((feat, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs text-slate-300">
                    <CheckCircle2 size={16} className="text-purple-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <Link
                to={user && role === "doctor" ? "/doctor" : "/login"}
                className="btn-primary w-full justify-center text-sm"
              >
                {user && role === "doctor" ? "Open Doctor Suite" : "Doctor Portal Login"} <ArrowRight size={16} />
              </Link>
            </div>

            {/* PATIENT WELLNESS PORTAL CARD */}
            <div className="glass-card p-8 border border-cyan-500/20 hover:border-cyan-500/50 transition-all duration-300 relative group overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-600/10 rounded-full blur-2xl group-hover:bg-cyan-600/20 transition" />

              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-900/40">
                  <HeartPulse size={26} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-full border border-cyan-500/20">
                    Patients Only (Login Required)
                  </span>
                  <h3 className="text-2xl font-bold text-white mt-1">Patient Wellness Portal</h3>
                </div>
              </div>

              <p className="text-slate-300 text-sm leading-relaxed mb-6">
                Your personal brain health companion. Track your daily vitality scores, converse with an empathetic AI Neuro-Counselor, and review your doctor’s prescriptions anytime.
              </p>

              <div className="space-y-3 mb-8">
                {[
                  "Daily Brain Health Index (Calm, Focus & Sleep Scores)",
                  "Interactive AI Neuro-Therapist Chatbot Companion",
                  "Brainwave Entrainment & Alpha Frequency Soundscapes",
                  "Doctor Prescriptions & Care Plan History"
                ].map((feat, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs text-slate-300">
                    <CheckCircle2 size={16} className="text-cyan-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <Link
                to={user && role === "patient" ? "/patient" : "/login"}
                className="btn-ghost w-full justify-center text-sm border-cyan-500/40 hover:bg-cyan-500/10 text-cyan-300"
              >
                {user && role === "patient" ? "Open Patient Portal" : "Patient Portal Login"} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 40+ RESEARCH MODULES HIGHLIGHT */}
      {/* ------------------------------------------------------------- */}
      <section className="py-20 px-6 bg-slate-950/60 relative z-10 border-y border-slate-800/80">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs font-bold tracking-widest uppercase text-purple-400">Extensive Capabilities</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
                40+ Cutting-Edge Neuroscience Modules
              </h2>
              <p className="text-slate-400 text-sm mt-2 max-w-xl">
                Organized into clean categorized suites with zero clutter — from AutoML signal classifiers to 3D Digital Twin simulations.
              </p>
            </div>
            <Link
              to={user && role === "researcher" ? "/research/dashboard" : "/login"}
              className="mt-4 md:mt-0 text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
            >
              <span>Explore Research Lab</span> <ChevronRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Waves,
                title: "Brain Mapping & FFT",
                tag: "Clinical",
                desc: "32-channel spectral power decomposition, topography, and real-time frequency distribution."
              },
              {
                icon: Cpu,
                title: "Digital Twin 3D",
                tag: "Simulation",
                desc: "Real-time hemodynamic & cortical telemetry simulating neural activation pathways."
              },
              {
                icon: Sparkles,
                title: "Explainable AI (XAI)",
                tag: "Machine Learning",
                desc: "Grad-CAM and SHAP importance maps pinpointing exact diagnostic biomarkers in signals."
              },
              {
                icon: Lock,
                title: "Federated Learning",
                tag: "Security",
                desc: "Privacy-preserving multi-hospital training without raw data leaving the client device."
              }
            ].map((mod, i) => (
              <div key={i} className="glass-card p-6 border border-slate-800 hover:border-cyan-500/30 group">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-slate-800 group-hover:bg-cyan-500/20 text-cyan-400 transition">
                    <mod.icon size={22} />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 uppercase">
                    {mod.tag}
                  </span>
                </div>
                <h3 className="font-bold text-base text-white mb-2 group-hover:text-cyan-400 transition">{mod.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{mod.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* STATS TICKER */}
      {/* ------------------------------------------------------------- */}
      <section className="py-16 px-6 border-b border-slate-800/80 z-10 relative">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="p-4">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">99.4%</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Diagnostic Precision</p>
          </div>
          <div className="p-4">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">40+</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Signal Processing Modules</p>
          </div>
          <div className="p-4">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">&lt; 15ms</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Real-Time Waveform Latency</p>
          </div>
          <div className="p-4">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">100%</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">HIPAA & Privacy Assured</p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* CTA BANNER */}
      {/* ------------------------------------------------------------- */}
      <section className="py-24 px-6 relative z-10">
        <div className="max-w-5xl mx-auto glass-card p-10 sm:p-14 text-center border border-cyan-500/30 relative overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-900/30 via-slate-900/60 to-cyan-900/30 pointer-events-none" />
          <div className="relative z-10 space-y-6">
            <div className="inline-flex justify-center animate-pulse-glow">
              <LogoMark size={56} />
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white">
              Ready to Experience the Future of NeuroTech?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
              Join leading medical clinics, researchers, and wellness seekers revolutionizing brain health with NeuroMind AI.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup" className="btn-primary text-sm px-8 py-3.5">
                Create Free Account <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn-ghost text-sm px-8 py-3.5">
                Explore Demo Accounts
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />

      {/* Google Auth Modal */}
      <GoogleAuthModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        defaultRole={googleModalRole}
      />
    </div>
  );
}
