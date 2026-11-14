import React, { useState } from "react";
import { User, CheckCircle, Shield, X, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "../../store/useAuthStore";
import { useNavigate } from "react-router-dom";

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: string;
}

export default function GoogleAuthModal({ isOpen, onClose }: GoogleAuthModalProps) {
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [customName, setCustomName] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  if (!isOpen) return null;

  const demoAccounts = [
    {
      name: "Dr. Sarah Jenkins, MD",
      email: "dr.jenkins@neuromind.ai",
      role: "doctor",
      badge: "Neurologist / Doctor",
      avatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&auto=format&fit=crop&q=80",
      desc: "Full clinical access, EEG analysis & patient prescriptions"
    },
    {
      name: "Alex Rivera",
      email: "alex.wellness@gmail.com",
      role: "patient",
      badge: "Patient / Client",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
      desc: "Personal brain health score, AI therapist & appointments"
    },
    {
      name: "Dr. Marcus Vance, PhD",
      email: "m.vance@neuro-research.org",
      role: "researcher",
      badge: "Senior Neuroscientist",
      avatar: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=100&auto=format&fit=crop&q=80",
      desc: "40+ research modules, AutoML, XAI & digital twin"
    }
  ];

  const handleSelectAccount = async (acc: typeof demoAccounts[0]) => {
    setLoading(true);
    try {
      const user = await googleLogin({
        email: acc.email,
        name: acc.name,
        role: acc.role
      });
      onClose();
      const role = (user.role || "").toLowerCase();
      if (role === "doctor") {
        navigate("/doctor");
      } else if (role === "patient") {
        navigate("/patient");
      } else if (role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail) return;
    setLoading(true);
    try {
      const user = await googleLogin({
        email: customEmail,
        name: customName || customEmail.split("@")[0],
        role: "patient"
      });
      onClose();
      const role = (user.role || "").toLowerCase();
      if (role === "doctor") {
        navigate("/doctor");
      } else if (role === "patient") {
        navigate("/patient");
      } else if (role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden p-6 text-white">
        {/* Glow corner */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <div>
              <h3 className="font-bold text-base text-white">Sign in with Google</h3>
              <p className="text-xs text-slate-400">Choose an account to continue to NeuroMind AI</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        {!showCustom ? (
          <div className="py-4 space-y-3">
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider px-1">Instant Demo Accounts</p>
            {demoAccounts.map((acc, i) => (
              <button
                key={i}
                disabled={loading}
                onClick={() => handleSelectAccount(acc)}
                className="w-full text-left p-3.5 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-cyan-500/50 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <img src={acc.avatar} alt={acc.name} className="w-10 h-10 rounded-full object-cover border border-cyan-500/30 group-hover:scale-105 transition" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white group-hover:text-cyan-400 transition">{acc.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        acc.role === "doctor" ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" :
                        acc.role === "patient" ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30" :
                        "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                      }`}>
                        {acc.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{acc.email}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{acc.desc}</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
              </button>
            ))}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowCustom(true)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 border border-cyan-500/20 transition text-center"
              >
                Use another Google Email Address →
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCustomGoogleSubmit} className="py-4 space-y-4">
            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1">Your Google Name</label>
              <input
                type="text"
                placeholder="Jane Smith"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="input-glass"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1">Your Google Email</label>
              <input
                type="email"
                required
                placeholder="you@gmail.com"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                className="input-glass"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300">
              <span className="text-cyan-400 font-semibold">Account Type:</span> New Google accounts are assigned the <b className="text-white">Patient</b> role. Clinical (Doctor) and Research credentials are provisioned by platform administrators.
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCustom(false)}
                className="btn-ghost flex-1 text-xs"
              >
                Back to Quick Select
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1 text-xs"
              >
                {loading ? "Authenticating..." : "Continue to Portal"}
              </button>
            </div>
          </form>
        )}

        {/* Footer info */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5"><Shield size={12} className="text-cyan-400" /> 256-Bit SSL Encrypted</span>
          <span>NeuroMind Identity v2.5</span>
        </div>
      </div>
    </div>
  );
}
