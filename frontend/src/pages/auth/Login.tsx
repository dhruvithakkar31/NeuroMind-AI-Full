import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../store/useAuthStore";
import { LogoMark } from "../../components/Logo";
import GoogleAuthModal from "../../components/auth/GoogleAuthModal";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Stethoscope, HeartPulse, FlaskConical, ShieldCheck, KeyRound } from "lucide-react";

export default function Login() {
  const nav = useNavigate();
  const { login, loginDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  /** Redirect user to their role's home workspace after login */
  const redirectToWorkspace = (role: string) => {
    const r = (role || "").toLowerCase();
    if (r === "doctor")     return nav("/doctor/dashboard");
    if (r === "patient")    return nav("/patient/dashboard");
    if (r === "admin")      return nav("/admin/dashboard");
    if (r === "researcher") return nav("/research/dashboard");
    nav("/login");
  };

  const loginAsDemo = async (demo: string) => {
    setLoading(true);
    setErr(null);
    try {
      const user = await loginDemo(demo);
      redirectToWorkspace(user.role);
    } catch (x: any) {
      setErr((x.response && x.response.data && x.response.data.detail) || x.message || "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = (userEmail: string, userPass: string) => {
    setEmail(userEmail);
    setPass(userPass);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      const user = await login(email, pass);
      redirectToWorkspace(user.role);
    } catch (x: any) {
      setErr((x.response && x.response.data && x.response.data.detail) || x.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen neural-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="particle w-2.5 h-2.5" style={{ top: "15%", left: "12%" }} />
        <div className="particle w-3.5 h-3.5" style={{ top: "68%", left: "82%", animationDelay: "1.2s" }} />
        <div className="particle w-2 h-2" style={{ top: "35%", left: "88%", animationDelay: "2.4s" }} />
        <div className="particle w-3 h-3" style={{ top: "78%", left: "22%", animationDelay: "3.5s" }} />
      </div>

      {/* Back to Home Button */}
      <Link 
        to="/" 
        className="absolute top-6 left-6 z-20 flex items-center gap-2 text-white/70 hover:text-cyan-400 transition-all text-sm font-medium bg-slate-900/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back to Home
      </Link>

      <div className="w-full max-w-md relative z-10 my-8">
        {/* Animated Logo */}
        <div className="flex justify-center mb-6 animate-pulse-glow">
          <LogoMark size={64} />
        </div>

        {/* Card */}
        <div className="glass-card p-8 md:p-9 shadow-2xl border border-white/10" style={{ borderRadius: "1.75rem" }}>
          {/* Heading */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Sign In to <span className="gradient-text">NeuroMind AI</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Enter credentials or pick a role-specific demo below
            </p>
          </div>

          {/* Built-in Demo Accounts Quick Selection */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
                <KeyRound size={12} className="text-cyan-400" /> 1-Click Built-in Demo Login
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.2 rounded-full border border-emerald-500/30">
                Ready
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-950/80 rounded-2xl border border-slate-800">
              {/* Doctor Demo */}
              <button
                type="button"
                onClick={() => loginAsDemo("doctor")}
                disabled={loading}
                className="text-left p-2.5 rounded-xl bg-purple-950/30 hover:bg-purple-900/50 border border-purple-500/30 hover:border-purple-500/60 transition group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-300">
                  <Stethoscope size={13} />
                  <span>Doctor Demo</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">doctor.demo@neuromind.ai</p>
                <p className="text-[9px] text-purple-400/80 mt-0.5">Pass: Doctor@12345</p>
              </button>

              {/* Patient Demo */}
              <button
                type="button"
                onClick={() => loginAsDemo("patient")}
                disabled={loading}
                className="text-left p-2.5 rounded-xl bg-cyan-950/30 hover:bg-cyan-900/50 border border-cyan-500/30 hover:border-cyan-500/60 transition group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                  <HeartPulse size={13} />
                  <span>Patient Demo</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">patient.demo@neuromind.ai</p>
                <p className="text-[9px] text-cyan-400/80 mt-0.5">Pass: Patient@12345</p>
              </button>

              {/* Researcher Demo */}
              <button
                type="button"
                onClick={() => loginAsDemo("researcher")}
                disabled={loading}
                className="text-left p-2.5 rounded-xl bg-blue-950/30 hover:bg-blue-900/50 border border-blue-500/30 hover:border-blue-500/60 transition group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-300">
                  <FlaskConical size={13} />
                  <span>Research Demo</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">researcher.demo@neuromind.ai</p>
                <p className="text-[9px] text-blue-400/80 mt-0.5">Pass: Research@12345</p>
              </button>

              {/* Admin Demo */}
              <button
                type="button"
                onClick={() => loginAsDemo("admin")}
                disabled={loading}
                className="text-left p-2.5 rounded-xl bg-amber-950/30 hover:bg-amber-900/50 border border-amber-500/30 hover:border-amber-500/60 transition group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <ShieldCheck size={13} />
                  <span>Admin Demo</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">admin.demo@neuromind.ai</p>
                <p className="text-[9px] text-amber-400/80 mt-0.5">Pass: Admin@12345</p>
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Or Standard Credentials</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-glass pl-10"
                />
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-cyan-400 hover:text-cyan-300 transition">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  className="input-glass pl-10 pr-10"
                />
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="remember"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-500 bg-slate-800"
              />
              <label htmlFor="remember" className="text-xs text-slate-400 cursor-pointer">
                Remember me on this browser
              </label>
            </div>

            {/* Error message */}
            {err && (
              <div className="text-xs text-rose-300 bg-rose-500/10 rounded-xl p-3 border border-rose-500/30">
                {err}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-sm py-3"
              style={{ opacity: loading ? 0.7 : 1 }}
            >
              {loading ? "Authenticating..." : "Sign In"}
              {!loading && <ArrowRight size={16} />}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-3">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">or continue with</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {/* Functional Google Login Button */}
            <button
              type="button"
              onClick={() => setIsGoogleModalOpen(true)}
              className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-cyan-500/40 transition-all flex items-center justify-center gap-3 shadow-sm group"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </form>
        </div>

        {/* Create Account Link */}
        <div className="glass rounded-2xl mt-5 px-6 py-3.5 text-center border border-white/10">
          <p className="text-xs text-slate-400">
            Don't have an account yet?{" "}
            <Link to="/signup" className="text-cyan-400 hover:text-cyan-300 font-semibold underline ml-1">
              Create Patient Account
            </Link>
          </p>
        </div>
      </div>

      {/* Google Auth Modal */}
      <GoogleAuthModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
      />
    </div>
  );
}
