import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Logo } from "../Logo";
import { useAuth } from "../../store/useAuthStore";
import {
  Stethoscope,
  HeartPulse,
  FlaskConical,
  ShieldCheck,
  LogOut,
  User,
  LayoutDashboard,
  Brain,
  Activity,
  FileText,
  Calendar,
  Database,
  Cpu,
  BarChart2,
  Users,
  Settings,
  ShieldAlert
} from "lucide-react";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (to: string) => location.pathname === to || location.pathname.startsWith(to + "/");
  const role = (user?.role || "").toLowerCase();

  // ─────────────────────────────────────────────────────────────
  // ROLE-BASED NAVIGATION LINKS (ONLY for Authenticated Users)
  // ─────────────────────────────────────────────────────────────
  const doctorLinks = [
    { label: "Doctor Suite", to: "/doctor", icon: Stethoscope },
    { label: "Patients", to: "/doctor?tab=patients", icon: Users },
    { label: "Diagnostics", to: "/doctor?tab=diagnostics", icon: Brain },
    { label: "Prescriptions", to: "/doctor?tab=prescriptions", icon: FileText },
    { label: "Preprocessing", to: "/preprocessing", icon: Activity },
    { label: "Telemetry", to: "/digital-twin", icon: Activity },
  ];

  const patientLinks = [
    { label: "Patient Hub", to: "/patient", icon: HeartPulse },
    { label: "AI Therapist", to: "/patient?tab=therapist", icon: Brain },
    { label: "Soundscapes", to: "/patient?tab=soundscapes", icon: Activity },
    { label: "Prescriptions", to: "/patient?tab=prescriptions", icon: FileText },
    { label: "Records", to: "/recordings", icon: Brain },
  ];

  const researcherLinks = [
    { label: "Research Dashboard", to: "/research/dashboard", icon: FlaskConical },
    { label: "Preprocessing", to: "/preprocessing", icon: Activity },
    { label: "Datasets", to: "/datasets", icon: Database },
    { label: "AutoML", to: "/automl", icon: Cpu },
    { label: "Experiments", to: "/experiments", icon: Activity },
    { label: "Analytics", to: "/statistics", icon: BarChart2 },
  ];

  const adminLinks = [
    { label: "Admin Dashboard", to: "/admin/dashboard", icon: ShieldCheck },
    { label: "Approvals", to: "/admin/approvals", icon: Users },
    { label: "User Management", to: "/admin/users", icon: Users },
    { label: "Audit Logs", to: "/admin/audit-logs", icon: FileText },
    { label: "System", to: "/admin/system", icon: Activity },
    { label: "Platform Settings", to: "/admin/settings", icon: Settings },
  ];

  // Public Links (ONLY when NOT logged in)
  const publicLinks = [
    { label: "Home", to: "/" },
    { label: "Features", to: "/features" },
    { label: "About", to: "/about" },
    { label: "Contact", to: "/contact" },
  ];

  // Select active navigation based strictly on authentication & role
  const activeLinks = !user
    ? publicLinks
    : role === "doctor"
    ? doctorLinks
    : role === "patient"
    ? patientLinks
    : role === "researcher"
    ? researcherLinks
    : role === "admin"
    ? adminLinks
    : [];

  const roleHome =
    role === "doctor"
      ? "/doctor"
      : role === "patient"
      ? "/patient"
      : role === "admin"
      ? "/admin"
      : "/research/dashboard";

  const roleBadge =
    role === "doctor"
      ? { text: "Doctor Suite", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" }
      : role === "patient"
      ? { text: "Patient Hub", color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" }
      : role === "researcher"
      ? { text: "Research Lab", color: "bg-blue-500/20 text-blue-300 border-blue-500/40" }
      : role === "admin"
      ? { text: "Admin Console", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" }
      : null;

  return (
    <nav className={"fixed top-0 left-0 right-0 z-50 transition-all duration-500 " + (scrolled ? "py-2.5" : "py-4")}>
      <div className="max-w-7xl mx-auto px-6">
        <div className={"flex items-center justify-between rounded-2xl px-6 py-2.5 transition-all duration-500 " + (scrolled ? "glass shadow-2xl bg-slate-900/90 border border-slate-700/60 backdrop-blur-md" : "bg-slate-950/40 border border-white/5 backdrop-blur-sm")}>
          
          {/* Brand Logo */}
          <Link to={user ? roleHome : "/"}>
            <Logo size={36} textClass="text-white" />
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-1.5">
            {activeLinks.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                className={"px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 " + (
                  isActive(l.to)
                    ? "text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 font-bold"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                )}
              >
                {l.icon && <l.icon size={13} className="shrink-0 text-slate-400" />}
                <span>{l.label}</span>
              </Link>
            ))}
          </div>

          {/* Right Action Area */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5">
                {roleBadge && (
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full border ${roleBadge.color}`}>
                    {roleBadge.text}
                  </span>
                )}
                <Link
                  to={roleHome}
                  className="btn-primary text-xs py-2 px-3.5 flex items-center gap-1.5"
                >
                  <LayoutDashboard size={13} />
                  <span>Workspace</span>
                </Link>
                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="btn-primary text-xs py-2 px-4 shadow-lg shadow-cyan-500/20"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="lg:hidden text-white p-2" onClick={() => setMobileOpen(!mobileOpen)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileOpen ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 glass bg-slate-900/95 rounded-2xl p-4 space-y-2 border border-slate-700 shadow-2xl">
            {activeLinks.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                className={"flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium transition-all " + (isActive(l.to) ? "text-cyan-400 bg-cyan-500/10 font-bold" : "text-slate-300 hover:text-white hover:bg-white/5")}
                onClick={() => setMobileOpen(false)}
              >
                {l.icon && <l.icon size={14} className="shrink-0" />}
                <span>{l.label}</span>
              </Link>
            ))}
            
            <div className="pt-2 border-t border-slate-800">
              {user ? (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-400 capitalize">{role} Account</span>
                  <button
                    onClick={() => { logout(); setMobileOpen(false); }}
                    className="btn-ghost text-xs py-1.5 px-3 text-rose-300 border-rose-500/30 hover:bg-rose-500/10"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    className="flex-1 text-center btn-ghost text-xs py-2"
                    onClick={() => setMobileOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="flex-1 text-center btn-primary text-xs py-2"
                    onClick={() => setMobileOpen(false)}
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
