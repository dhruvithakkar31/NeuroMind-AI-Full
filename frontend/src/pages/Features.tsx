import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { Zap, MessageCircle, Heart, Brain, Target, Shield, TrendingUp, Activity, ArrowRight, BarChart3, FileText } from "lucide-react";

export default function Features() {
  const features = [
    { icon: MessageCircle, title: "AI Chat Assistant", desc: "Smart AI-powered conversations and emotional support for daily mental wellness." },
    { icon: Heart, title: "Mood Tracking", desc: "Track emotions, frequency bands, and wellness trends with real-time analytics." },
    { icon: Brain, title: "Mental Health Analysis", desc: "AI-generated insights based on neural patterns and signal processing." },
    { icon: Target, title: "Personalized Recommendations", desc: "Custom growth plans and recommendations powered by machine learning." },
    { icon: Shield, title: "Secure & Private", desc: "End-to-end encryption, RBAC, pseudonymous data protection." },
    { icon: TrendingUp, title: "Progress Dashboard", desc: "Visual progress tracking with charts, reports, and trend analysis." },
    { icon: BarChart3, title: "Reports & Insights", desc: "Generate PDF reports with real measurements, graphs, and evaluation results." },
    { icon: Activity, title: "Smart Insights", desc: "Real-time signal quality monitoring and anomaly detection." },
  ];
  const additional = ["40+ Research Modules", "EEG/ECG/EMG Support", "Scientific Signal Preprocessing", "Real-Time WebSocket Telemetry", "Brain Mapping", "Sleep Staging", "AutoML Lab", "XAI & SHAP", "ERP Analysis", "Connectivity Matrix"];

  return (
    <div className="min-h-screen neural-bg text-white">
      <Navbar />

      <section className="py-32">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Zap size={14} style={{ color: "#00D4FF" }} />
              <span className="text-xs text-white/70">Features</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">Platform <span className="gradient-text">Features</span></h1>
            <p className="text-white/50 max-w-2xl mx-auto">Everything you need for neuroscience research and mental wellness analysis</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="glass-card p-6 group">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}>
                  <f.icon size={24} className="text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* Additional */}
          <div className="mt-12">
            <h3 className="text-xl font-bold text-center mb-6">Additional Capabilities</h3>
            <div className="flex flex-wrap justify-center gap-3">
              {additional.map((a, i) => (
                <div key={i} className="glass rounded-xl px-4 py-2 flex items-center gap-2">
                  <Activity size={14} style={{ color: "#00D4FF" }} />
                  <span className="text-xs text-white/70">{a}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-16">
            <Link to="/signup" className="btn-primary">Get Started <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}