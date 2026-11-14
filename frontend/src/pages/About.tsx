import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { Brain, CheckCircle2, Target, Eye, ArrowRight, Users, Rocket, Sparkles, TrendingUp, Shield, Zap, Heart, Award } from "lucide-react";

export default function About() {
  const stats = [
    { value: "40+", label: "Research Modules", icon: Brain },
    { value: "99.9%", label: "Uptime", icon: TrendingUp },
    { value: "256-bit", label: "Encryption", icon: Shield },
    { value: "24/7", label: "AI Support", icon: Zap },
  ];

  const reasons = [
    { icon: Brain, title: "AI-Powered Assistance", desc: "Real EEG/ECG/EMG signal processing with AI" },
    { icon: Target, title: "Personalized Recommendations", desc: "Custom growth plans based on neural patterns" },
    { icon: Heart, title: "Mood & Wellness Tracking", desc: "Track emotions and frequency band trends" },
    { icon: Shield, title: "Privacy-First Architecture", desc: "RBAC, audit logs, pseudonymous data" },
    { icon: Zap, title: "Real-Time Insights", desc: "Live signal quality and anomaly detection" },
    { icon: Award, title: "Smart Progress Monitoring", desc: "Longitudinal analytics and reports" },
  ];

  const team = [
    { name: "AI Research Team", role: "Machine Learning & Neuroscience", icon: Brain },
    { name: "Signal Processing Team", role: "EEG/ECG/EMG Experts", icon: Zap },
    { name: "Platform Engineering", role: "Full-Stack & DevOps", icon: Rocket },
    { name: "UX Research", role: "Design & User Experience", icon: Sparkles },
  ];

  const timeline = [
    { year: "2025", title: "Research Started", desc: "NeuroMind AI concept born from neuroscience research" },
    { year: "2025", title: "Platform Built", desc: "40+ research modules with real signal processing" },
    { year: "2026", title: "Public Launch", desc: "Available for researchers worldwide" },
    { year: "2026", title: "AI Enhancement", desc: "EEGNet, AutoML, and XAI integration" },
  ];

  return (
    <div className="min-h-screen neural-bg text-white">
      <Navbar />

      {/* Hero */}
      <section className="pt-32 pb-12">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
            <Brain size={14} style={{ color: "#00D4FF" }} />
            <span className="text-xs text-white/70">About Us</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            About <span className="gradient-text">NeuroMind AI</span>
          </h1>
          <p className="text-lg text-white/60 leading-relaxed max-w-2xl mx-auto">
            NeuroMind AI is an advanced neurotechnology and biosignal intelligence platform dedicated to Decoding the Brain with Precision AI.
          </p>
          <p className="text-white/50 leading-relaxed mt-4 max-w-2xl mx-auto">
            By uniting Artificial Intelligence, Deep Learning, Neuroscience, Brain Signal Intelligence, and Human Wellbeing, we empower clinicians, researchers, and individuals to decode neural dynamics and pioneer breakthroughs in brain health.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="glass-card p-8">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}>
                <Target size={24} className="text-white" />
              </div>
              <h2 className="text-xl font-bold text-white mb-3">Our Mission</h2>
              <p className="text-sm text-white/60 leading-relaxed">
                To make intelligent mental wellness support accessible, personalized, and available anytime through responsible Artificial Intelligence.
              </p>
            </div>
            <div className="glass-card p-8">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: "linear-gradient(135deg, #3B82F6, #00D4FF)" }}>
                <Eye size={24} className="text-white" />
              </div>
              <h2 className="text-xl font-bold text-white mb-3">Our Vision</h2>
              <p className="text-sm text-white/60 leading-relaxed">
                To become the most trusted AI companion for mental wellness, emotional intelligence, and self-improvement across the world.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why NeuroMind */}
      <section className="py-12">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Sparkles size={14} style={{ color: "#00D4FF" }} />
              <span className="text-xs text-white/70">Why Choose Us</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Why <span className="gradient-text">NeuroMind AI?</span></h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reasons.map((r, i) => (
              <div key={i} className="glass-card p-5 group">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}>
                  <r.icon size={18} className="text-white" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{r.title}</h3>
                <p className="text-xs text-white/50 leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Rocket size={14} style={{ color: "#00D4FF" }} />
              <span className="text-xs text-white/70">Our Journey</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Project <span className="gradient-text">Timeline</span></h2>
          </div>
          <div className="space-y-4">
            {timeline.map((t, i) => (
              <div key={i} className="glass-card p-5 flex items-start gap-4">
                <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg, #6D28FF, #00D4FF)" }}>
                  <span className="text-xs font-bold text-white">{t.year}</span>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{t.title}</h3>
                  <p className="text-xs text-white/50 mt-1">{t.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-12">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Users size={14} style={{ color: "#00D4FF" }} />
              <span className="text-xs text-white/70">Our Team</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Meet the <span className="gradient-text">Team</span></h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {team.map((t, i) => (
              <div key={i} className="glass-card p-5 text-center">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}>
                  <t.icon size={24} className="text-white" />
                </div>
                <h3 className="text-sm font-semibold text-white">{t.name}</h3>
                <p className="text-xs text-white/50 mt-1">{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((s, i) => (
              <div key={i} className="glass-card p-6 text-center">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-3" style={{ background: "linear-gradient(135deg, #6D28FF, #00D4FF)" }}>
                  <s.icon size={18} className="text-white" />
                </div>
                <p className="text-3xl font-bold gradient-text">{s.value}</p>
                <p className="text-xs text-white/50 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <div className="glass-card p-10">
            <h2 className="text-3xl font-bold mb-4">Ready to <span className="gradient-text">get started?</span></h2>
            <p className="text-sm text-white/50 mb-6">Join NeuroMind AI and start your neuroscience research journey today.</p>
            <Link to="/signup" className="btn-primary">Create Account <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}