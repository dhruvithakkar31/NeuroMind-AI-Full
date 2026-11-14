import { useState } from "react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { Mail, Phone, MapPin, ArrowRight, Twitter, Github, Linkedin } from "lucide-react";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email) return;
    setSubmitted(true);
    setForm({ name: "", email: "", message: "" });
    setTimeout(() => setSubmitted(false), 6000);
  };

  return (
    <div className="min-h-screen neural-bg text-white">
      <Navbar />

      <section className="py-32">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-4">
              <Mail size={14} style={{ color: "#00D4FF" }} />
              <span className="text-xs text-white/70">Contact</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-4">Get in <span className="gradient-text">Touch</span></h1>
            <p className="text-white/50">Have questions? We're here to help.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Info */}
            <div className="space-y-4">
              <div className="glass-card p-6 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}><Mail size={18} className="text-white" /></div>
                <div><p className="text-sm text-white/50">Email</p><p className="text-white"><a href="mailto:neuromind.ai@gmail.com">neuromind.ai@gmail.com</a></p></div>
              </div>
              <div className="glass-card p-6 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}><Phone size={18} className="text-white" /></div>
                <div><p className="text-sm text-white/50">Phone</p><p className="text-white"><a href="tel:+919974751099">+91 9974751099</a></p></div>
              </div>
              <div className="glass-card p-6 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #6D28FF, #3B82F6)" }}><MapPin size={18} className="text-white" /></div>
                <div><p className="text-sm text-white/50">Location</p><p className="text-white">Ahmedabad, Gujarat, India</p></div>
              </div>
              <div className="glass-card p-6">
                <p className="text-sm text-white/50 mb-3">Follow Us</p>
                <div className="flex gap-3">
                  <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-white transition" style={{ color: "#00D4FF" }}><Twitter size={16} /></a>
                  <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-white transition" style={{ color: "#00D4FF" }}><Github size={16} /></a>
                  <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-white transition" style={{ color: "#00D4FF" }}><Linkedin size={16} /></a>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="glass-card p-8">
              {submitted ? (
                <div className="p-6 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-center space-y-2 animate-fade-in">
                  <div className="w-12 h-12 rounded-full bg-cyan-500/20 text-cyan-300 grid place-items-center mx-auto">
                    ✓
                  </div>
                  <h4 className="text-lg font-bold text-white">Inquiry Received</h4>
                  <p className="text-xs text-slate-300">
                    Thank you! Your message has been routed to our clinical intelligence team. We will respond within 24 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs text-white/50 mb-1.5 block">Name</label>
                    <input required className="input-glass" placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-white/50 mb-1.5 block">Email</label>
                    <input required type="email" className="input-glass" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-white/50 mb-1.5 block">Message</label>
                    <textarea required className="input-glass min-h-[120px] resize-none" placeholder="Tell us about your project or clinical inquiry..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                  </div>
                  <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
                    <span>Send Message</span>
                    <ArrowRight size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}