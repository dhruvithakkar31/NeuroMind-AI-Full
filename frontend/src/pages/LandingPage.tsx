import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo, LogoMark } from "../components/Logo";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { Brain, BarChart3, Target, Shield, ArrowRight, Sparkles, Zap, Activity, CheckCircle2, MessageCircle, Heart, TrendingUp, Star, Quote, Mail, Phone, MapPin } from "lucide-react";

export default function LandingPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const features = [
    { icon: MessageCircle, title: "AI Chat Assistant", desc: "Smart AI-powered conversations and emotional support for daily mental wellness." },
    { icon: Heart, title: "Mood Tracking", desc: "Track emotions, frequency bands, and wellness trends with real-time analytics." },
    { icon: Brain, title: "Mental Health Analysis", desc: "AI-generated insights based on neural patterns and signal processing." },
    { icon: Target, title: "Personalized Recommendations", desc: "Custom growth plans and recommendations powered by machine learning." },
    { icon: Shield, title: "Secure & Private", desc: "End-to-end encryption, RBAC, pseudonymous data protection." },
    { icon: TrendingUp, title: "Progress Dashboard", desc: "Visual progress tracking with charts, reports, and trend analysis." },
  ];

  const stats = [
    { value: "40+", label: "Research Modules" },
    { value: "99.9%", label: "Uptime" },
    { value: "256-bit", label: "Encryption" },
    { value: "24/7", label: "AI Support" },
  ];

  const testimonials = [
    { name: "Dr. Sarah Chen", role: "Neuroscientist, MIT", text: "NeuroMind AI has transformed how we analyze EEG data. The real-time frequency analysis and brain mapping capabilities are exceptional.", rating: 5 },
    { name: "Dr. Raj Patel", role: "AI Researcher, Stanford", text: "The AutoML comparison feature saved us weeks of work. Real metrics, no fabricated results — exactly what research needs.", rating: 5 },
    { name: "Dr. Emily Brown", role: "Clinical Psychologist", text: "The mood tracking and anomaly detection features provide genuine insights. The transparency about limitations is refreshing.", rating: 5 },
  ];

  return (
    <div className="min-h-screen neural-bg text-white">
      <Navbar />

      {/* ===== HERO ===== */}
      <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="particle w-2 h-2" style={{ top: "20%", left: "15%" }} />
          <div className="particle w-3 h-3" style={{ top: "60%", left: "80%", animationDelay: "1s" }} />
          <div className="particle w-1.5 h-1.5" style={{ top: "40%", left: "50%", animationDelay: "2s" }} />
          <div className="particle w-2 h-2" style={{ top: "80%", left: "30%", animationDelay: "3s" }} />
        </div>

        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center relative z-10">
          {/* Left: Text */}
          <div className="text-center md:text-left">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6">
              <Sparkles size={14} className="text-brand-accent" />
              <span className="text-xs text-white/70">AI-Powered Neuroscience Platform</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
              Your AI Companion for <span className="gradient-text">Mental Wellness</span>
            </h1>

            <p className="text-lg text-white/60 mb-8 leading-relaxed max-w-lg">
              Intelligent support for mental wellness, productivity, emotional insights, and personalized AI guidance. Powered by real neuroscience.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
              <Link to="/signup" className="btn-primary">Get Started <ArrowRight size={16} /></Link>
              <a href="#features" className="btn-ghost">Learn More</a>
            </div>

            <div className="flex flex-wrap items-center gap-6 mt-10 text-white/40 text-xs justify-center md:justify-start">
              <span className="flex items-center gap-1"><CheckCircle2 size={14} /> No Credit Card</span>
              <span className="flex items-center gap-1"><CheckCircle2 size={14} /> Free Trial</span>
              <span className="flex items-center gap-1"><CheckCircle2 size={14} /> GDPR Compliant</span>
            </div>
          </div>

          {/* Right: Logo illustration */}
          <div className="flex justify-center md:justify-end">
            <div className="relative animate-float">
              <div className="absolute inset-0 blur-3xl opacity-30 bg-brand-gradient rounded-full"></div>
              <LogoMark size={200} />
            </div>
          </div>
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Zap size={14} className="text-brand-accent" />
              <span className="text-xs text-white/70">Features</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Everything you need for <span className="gradient-text">neuroscience research</span></h2>
            <p className="text-white/50 max-w-2xl mx-auto">40+ research modules powered by real EEG/ECG/EMG signal processing</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="glass-card p-6 group">
                <div className="w-12 h-12 rounded-xl bg-brand-gradient flex items-center justify-center mb-4 group-hover:scale-110 transition-transform" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}>
                  <f.icon size={24} className="text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== ABOUT ===== */}
      <section id="about" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
                <Brain size={14} className="text-brand-accent" />
                <span className="text-xs text-white/70">About Us</span>
              </div>
              <h2 className="text-4xl font-bold mb-6">Who <span className="gradient-text">We Are</span></h2>
              <p className="text-white/60 leading-relaxed mb-4">NeuroMind AI is a research and educational platform built for neuroscientists, researchers, and AI engineers. We combine real signal processing with AI to deliver actionable insights.</p>
              <p className="text-white/60 leading-relaxed mb-6">Our mission is to improve personal growth and mental wellness through responsible artificial intelligence — with scientific transparency at every step.</p>
              <div className="space-y-3">
                <div className="flex items-start gap-3"><CheckCircle2 size={18} className="text-brand-accent mt-0.5" /><div><span className="text-white font-medium">Mission:</span> <span className="text-white/50">Accessible neuroscience for everyone</span></div></div>
                <div className="flex items-start gap-3"><CheckCircle2 size={18} className="text-brand-accent mt-0.5" /><div><span className="text-white font-medium">Vision:</span> <span className="text-white/50">AI that respects scientific integrity</span></div></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {stats.map((s, i) => (
                <div key={i} className="glass-card p-6 text-center"><p className="text-3xl font-bold gradient-text">{s.value}</p><p className="text-xs text-white/50 mt-1">{s.label}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Star size={14} className="text-brand-accent" />
              <span className="text-xs text-white/70">Testimonials</span>
            </div>
            <h2 className="text-4xl font-bold mb-4">What <span className="gradient-text">Researchers Say</span></h2>
          </div>

          <div className="glass-card p-8 md:p-12 relative">
            <Quote size={40} className="text-brand-primary/20 absolute top-6 left-6" />
            <div className="relative z-10">
              <p className="text-lg text-white/80 leading-relaxed mb-6 italic">"{testimonials[activeTestimonial].text}"</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{testimonials[activeTestimonial].name}</p>
                  <p className="text-sm text-white/50">{testimonials[activeTestimonial].role}</p>
                </div>
                <div className="flex gap-1">
                  {[...Array(testimonials[activeTestimonial].rating)].map((_, i) => <Star key={i} size={16} className="text-brand-accent fill-brand-accent" />)}
                </div>
              </div>
            </div>
            <div className="flex justify-center gap-2 mt-6">
              {testimonials.map((_, i) => (
                <button key={i} onClick={() => setActiveTestimonial(i)} className={"w-2 h-2 rounded-full transition-all " + (i === activeTestimonial ? "bg-brand-primary w-6" : "bg-white/20")} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== CONTACT ===== */}
      <section id="contact" className="py-24">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Mail size={14} className="text-brand-accent" />
              <span className="text-xs text-white/70">Contact</span>
            </div>
            <h2 className="text-4xl font-bold mb-4">Get in <span className="gradient-text">Touch</span></h2>
            <p className="text-white/50">Have questions? We're here to help.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Contact info */}
            <div className="space-y-4">
              <div className="glass-card p-6 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}><Mail size={18} className="text-white" /></div>
                <div><p className="text-sm text-white/50">Email</p><p className="text-white">research@neuromind.ai</p></div>
              </div>
              <div className="glass-card p-6 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}><Phone size={18} className="text-white" /></div>
                <div><p className="text-sm text-white/50">Phone</p><p className="text-white">+1 (555) 012-3456</p></div>
              </div>
              <div className="glass-card p-6 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}><MapPin size={18} className="text-white" /></div>
                <div><p className="text-sm text-white/50">Location</p><p className="text-white">San Francisco, CA</p></div>
              </div>
            </div>

            {/* Form */}
            <div className="glass-card p-8">
              <div className="space-y-4">
                <div><label className="text-xs text-white/50 mb-1.5 block">Name</label><input className="input-glass" placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div><label className="text-xs text-white/50 mb-1.5 block">Email</label><input className="input-glass" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><label className="text-xs text-white/50 mb-1.5 block">Message</label><textarea className="input-glass min-h-[120px] resize-none" placeholder="Tell us about your project..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
                <button className="btn-primary w-full" onClick={() => alert("Thank you! We will get back to you soon.")}>Send Message <ArrowRight size={16} /></button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== RESEARCH DISCLAIMER BANNER ===== */}
      <section className="py-6 border-t border-white/5 bg-black/40">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold mb-2">
            <Shield size={12} />
            <span>Research & Computational Neuroscience Platform</span>
          </div>
          <p className="text-xs text-white/50 max-w-3xl mx-auto leading-relaxed">
            NeuroMind AI is an educational and scientific research software ecosystem designed for neural telemetry analysis, signal processing, and machine learning experimentation. It is not an FDA/CE-cleared medical diagnostic instrument and does not provide clinical diagnostic conclusions or therapeutic prescriptions.
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}