import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../store/useAuthStore";
import { LogoMark } from "../../components/Logo";
import GoogleAuthModal from "../../components/auth/GoogleAuthModal";
import {
  User as UserIcon,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  HeartPulse,
  Stethoscope,
  FlaskConical,
  Shield,
  CheckCircle2,
  Building,
  GraduationCap,
  Award,
} from "lucide-react";

export default function Signup() {
  const nav = useNavigate();
  const { signup } = useAuth();
  const [selectedRole, setSelectedRole] = useState<"patient" | "doctor" | "researcher">("patient");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [qualification, setQualification] = useState("");
  const [institution, setInstitution] = useState("");
  const [experienceYears, setExperienceYears] = useState<number>(0);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  const validateEmail = (e: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (!name.trim()) {
      setErr("Please enter your full name.");
      return;
    }
    if (!validateEmail(email)) {
      setErr("Please provide a valid email address.");
      return;
    }
    if (pass.length < 8) {
      setErr("Password must be at least 8 characters long.");
      return;
    }
    if (pass !== confirmPass) {
      setErr("Passwords do not match. Please re-enter both passwords.");
      return;
    }
    if (selectedRole !== "patient" && !qualification.trim()) {
      setErr("Please provide your qualification or degree.");
      return;
    }
    if (selectedRole !== "patient" && !institution.trim()) {
      setErr("Please provide your affiliated hospital or research institution.");
      return;
    }
    if (!agreeTerms) {
      setErr("Please agree to the Terms of Service & Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      await signup(
        email,
        pass,
        name.trim(),
        selectedRole,
        selectedRole !== "patient" ? qualification.trim() : undefined,
        selectedRole !== "patient" ? institution.trim() : undefined,
        selectedRole !== "patient" ? Number(experienceYears) || 0 : undefined
      );

      // Clear any auto-stored session so applicant explicitly signs in
      localStorage.removeItem("neuromind_token");
      localStorage.removeItem("neuromind_user");

      setIsSuccess(true);
      setTimeout(() => {
        nav("/login");
      }, 4000);
    } catch (x: any) {
      const msg =
        (x.response && x.response.data && x.response.data.detail) ||
        x.message ||
        "Registration failed. Email may already be in use.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen neural-bg flex items-center justify-center p-4 md:p-6 relative overflow-hidden">
      {/* Background Neural Particles */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="particle w-2.5 h-2.5" style={{ top: "12%", left: "10%" }} />
        <div className="particle w-3.5 h-3.5" style={{ top: "65%", left: "85%", animationDelay: "1.5s" }} />
        <div className="particle w-2 h-2" style={{ top: "40%", left: "90%", animationDelay: "2.8s" }} />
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

      <div className="w-full max-w-lg relative z-10 my-8">
        {/* Animated Logo */}
        <div className="flex justify-center mb-5 animate-pulse-glow">
          <LogoMark size={58} />
        </div>

        {/* Card */}
        <div className="glass-card p-6 md:p-8 shadow-2xl border border-white/10" style={{ borderRadius: "1.75rem" }}>
          {isSuccess ? (
            <div className="text-center py-6 space-y-4 animate-fade-in">
              <div
                className={`w-16 h-16 rounded-full grid place-items-center mx-auto border ${
                  selectedRole === "patient"
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                    : "bg-amber-500/20 text-amber-400 border-amber-500/40"
                }`}
              >
                <CheckCircle2 size={36} />
              </div>
              <h2 className="text-2xl font-extrabold text-white">
                {selectedRole === "patient" ? "Account Created Successfully!" : "Access Request Submitted!"}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed px-2">
                {selectedRole === "patient"
                  ? "Your Patient account has been activated. Please sign in to enter your personalized wellness hub."
                  : `Your ${selectedRole.toUpperCase()} access request is now pending verification. Platform administrators will review your credentials before granting workspace access.`}
              </p>
              <div className="pt-2">
                <Link to="/login" className="btn-primary w-full text-xs py-3 block text-center">
                  Proceed to Sign In Now →
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center mb-5">
                <h1 className="text-2xl font-extrabold text-white tracking-tight">Create Your Account</h1>
                <p className="text-xs text-slate-400 mt-1">Select your account type and provide your registration details</p>
              </div>

              {/* Account Type Selector */}
              <div className="mb-5">
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRole("patient")}
                    className={`p-2.5 rounded-xl border text-left transition flex flex-col items-center text-center ${
                      selectedRole === "patient"
                        ? "bg-cyan-500/20 border-cyan-400 text-white shadow-md shadow-cyan-950/50"
                        : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <HeartPulse
                      size={18}
                      className={selectedRole === "patient" ? "text-cyan-400 mb-1" : "text-slate-500 mb-1"}
                    />
                    <span className="text-xs font-bold block">Patient</span>
                    <span className="text-[9px] text-emerald-400 mt-0.5">Instant Access</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole("doctor")}
                    className={`p-2.5 rounded-xl border text-left transition flex flex-col items-center text-center ${
                      selectedRole === "doctor"
                        ? "bg-purple-500/20 border-purple-400 text-white shadow-md shadow-purple-950/50"
                        : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <Stethoscope
                      size={18}
                      className={selectedRole === "doctor" ? "text-purple-400 mb-1" : "text-slate-500 mb-1"}
                    />
                    <span className="text-xs font-bold block">Doctor</span>
                    <span className="text-[9px] text-amber-400 mt-0.5">Approval Required</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole("researcher")}
                    className={`p-2.5 rounded-xl border text-left transition flex flex-col items-center text-center ${
                      selectedRole === "researcher"
                        ? "bg-blue-500/20 border-blue-400 text-white shadow-md shadow-blue-950/50"
                        : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <FlaskConical
                      size={18}
                      className={selectedRole === "researcher" ? "text-blue-400 mb-1" : "text-slate-500 mb-1"}
                    />
                    <span className="text-xs font-bold block">Researcher</span>
                    <span className="text-[9px] text-amber-400 mt-0.5">Approval Required</span>
                  </button>
                </div>

                {selectedRole !== "patient" && (
                  <div className="flex items-start gap-2 mt-2.5 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300">
                    <Shield size={14} className="shrink-0 mt-0.5 text-amber-400" />
                    <span>
                      {selectedRole === "doctor" ? "Doctor clinical" : "Researcher lab"} access requires credential
                      verification. Your account status will remain <strong>Pending</strong> until approved by a platform
                      administrator.
                    </span>
                  </div>
                )}
              </div>

              <form onSubmit={submit} className="space-y-3.5">
                {/* Full Name */}
                <div>
                  <label className="text-xs text-slate-300 mb-1 block font-medium">Full Name</label>
                  <div className="relative">
                    <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-glass pl-11 text-xs py-2.5"
                      placeholder={selectedRole === "doctor" ? "Dr. Jane Smith" : "Jane Smith"}
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="text-xs text-slate-300 mb-1 block font-medium">Email Address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-glass pl-11 text-xs py-2.5"
                      placeholder="user@hospital.org"
                    />
                  </div>
                </div>

                {/* Role-Specific Fields for Doctor and Researcher */}
                {selectedRole !== "patient" && (
                  <div className="space-y-3 p-3 bg-slate-950/40 rounded-2xl border border-slate-800">
                    <div>
                      <label className="text-xs text-slate-300 mb-1 block font-medium">
                        {selectedRole === "doctor" ? "Medical Qualification / Specialty" : "Academic Degree / Discipline"}
                      </label>
                      <div className="relative">
                        <GraduationCap size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={qualification}
                          onChange={(e) => setQualification(e.target.value)}
                          className="input-glass pl-11 text-xs py-2.5"
                          placeholder={selectedRole === "doctor" ? "MD, Neurology / MBBS" : "Ph.D. in Computational Neuroscience"}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-300 mb-1 block font-medium">
                        {selectedRole === "doctor" ? "Hospital / Clinical Center" : "University / Research Institute"}
                      </label>
                      <div className="relative">
                        <Building size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={institution}
                          onChange={(e) => setInstitution(e.target.value)}
                          className="input-glass pl-11 text-xs py-2.5"
                          placeholder="e.g. Stanford University Medical Center"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-300 mb-1 block font-medium">Years of Experience</label>
                      <div className="relative">
                        <Award size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(parseInt(e.target.value) || 0)}
                          className="input-glass pl-11 text-xs py-2.5"
                          placeholder="5"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Password Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-300 mb-1 block font-medium">Password (min 8 chars)</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPass ? "text" : "password"}
                        required
                        minLength={8}
                        value={pass}
                        onChange={(e) => setPass(e.target.value)}
                        className="input-glass pl-9 pr-9 text-xs py-2.5"
                        placeholder="••••••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 mb-1 block font-medium">Confirm Password</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showConfirmPass ? "text" : "password"}
                        required
                        minLength={8}
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        className="input-glass pl-9 pr-9 text-xs py-2.5"
                        placeholder="••••••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showConfirmPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Terms and Conditions Checkbox */}
                <div className="flex items-start gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded accent-cyan-500 bg-slate-800"
                  />
                  <label htmlFor="terms" className="text-[11px] text-slate-400 leading-tight cursor-pointer">
                    I agree to the{" "}
                    <Link to="/about" className="text-cyan-400 hover:underline">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link to="/about" className="text-cyan-400 hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </label>
                </div>

                {err && (
                  <div className="text-xs text-rose-300 bg-rose-500/10 rounded-xl p-3 border border-rose-500/30">
                    {err}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full text-sm py-3 mt-1"
                  style={{ opacity: loading ? 0.7 : 1 }}
                >
                  {loading
                    ? "Submitting..."
                    : selectedRole === "patient"
                    ? "Create Patient Account"
                    : `Submit ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Access Request`}
                  {!loading && <ArrowRight size={16} />}
                </button>

                {/* Google Signup for Patient */}
                {selectedRole === "patient" && (
                  <>
                    <div className="flex items-center gap-3 my-2">
                      <div className="flex-1 h-px bg-white/10" />
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                        or continue with
                      </span>
                      <div className="flex-1 h-px bg-white/10" />
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsGoogleModalOpen(true)}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-cyan-500/40 transition-all flex items-center justify-center gap-3 shadow-sm"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          fill="#EA4335"
                        />
                      </svg>
                      <span>Sign up with Google</span>
                    </button>
                  </>
                )}
              </form>
            </>
          )}
        </div>

        <div className="glass rounded-2xl mt-4 px-6 py-3 text-center border border-white/10">
          <p className="text-xs text-slate-400">
            Already registered?{" "}
            <Link to="/login" className="font-bold text-cyan-400 hover:text-cyan-300 ml-1">
              Sign In
            </Link>
          </p>
        </div>
      </div>

      <GoogleAuthModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        defaultRole="patient"
      />
    </div>
  );
}
