// src/components/layout/Layout.tsx
// Authenticated shell layout — shown for all logged-in users.
// Role is fixed from backend — no switcher, no frontend role override.

import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../../store/useAuthStore';
import {
  Stethoscope, HeartPulse, FlaskConical, ShieldCheck,
  Upload, LogOut, Menu,
} from 'lucide-react';

// Role → workspace tab definition (each role sees ONLY their own tab)
const WORKSPACE_TABS = {
  doctor: [
    {
      to: '/doctor',
      label: 'Doctor Suite',
      icon: Stethoscope,
      color: 'from-purple-600 to-indigo-600',
      activeText: 'text-white',
      inactiveText: 'text-purple-300',
      badge: 'Clinical',
      badgeBg: 'bg-purple-400/20',
    },
  ],
  patient: [
    {
      to: '/patient',
      label: 'Patient Hub',
      icon: HeartPulse,
      color: 'from-cyan-500 to-blue-600',
      activeText: 'text-slate-950 font-extrabold',
      inactiveText: 'text-cyan-300',
      badge: 'Personal',
      badgeBg: 'bg-cyan-400/20',
    },
  ],
  researcher: [
    {
      to: '/dashboard',
      label: 'Research Lab',
      icon: FlaskConical,
      color: 'from-blue-600 to-violet-600',
      activeText: 'text-white',
      inactiveText: 'text-blue-300',
      badge: '40+ Modules',
      badgeBg: 'bg-blue-400/20',
    },
  ],
  admin: [
    {
      to: '/admin',
      label: 'Admin & Platform',
      icon: ShieldCheck,
      color: 'from-amber-600 to-orange-600',
      activeText: 'text-white',
      inactiveText: 'text-amber-300',
      badge: 'System',
      badgeBg: 'bg-amber-400/20',
    },
  ],
};

// Role display config
const ROLE_BADGE: Record<string, { label: string; cls: string }> = {
  doctor:     { label: 'Doctor',     cls: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  patient:    { label: 'Patient',    cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
  researcher: { label: 'Researcher', cls: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  admin:      { label: 'Admin',      cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
};

export default function Layout() {
  const loc = useLocation();
  const nav = useNavigate();
  const [hydrated, setHydrated] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { user, init, logout } = useAuth();

  useEffect(() => {
    if (typeof init === 'function') init();
    setHydrated(true);
  }, [init]);

  if (!hydrated) return null;

  // Guard: redirect to login if not authenticated
  const storedToken = localStorage.getItem('nm_token');
  if (!storedToken && !user) {
    return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  }

  // Normalize role to lowercase (handles "RESEARCHER" from DB)
  const role = (user?.role || '').toLowerCase() || 'patient';
  const tabs = WORKSPACE_TABS[role as keyof typeof WORKSPACE_TABS] || WORKSPACE_TABS.patient;
  const badge = ROLE_BADGE[role] || { label: role, cls: 'bg-slate-500/20 text-slate-300 border-slate-500/30' };

  // Determine active tab
  const isActive = (to: string) => {
    if (to === '/dashboard') return loc.pathname.startsWith('/dashboard') || loc.pathname.startsWith('/experiments') || loc.pathname.startsWith('/datasets');
    if (to === '/doctor')  return loc.pathname.startsWith('/doctor');
    if (to === '/patient') return loc.pathname.startsWith('/patient');
    if (to === '/admin')   return loc.pathname.startsWith('/admin');
    return loc.pathname === to;
  };

  const displayName = user?.full_name || user?.email || 'User';
  const initials = displayName[0]?.toUpperCase() ?? 'U';

  return (
    <div className="min-h-screen flex bg-[#0B0F19] text-white">
      {/* Role-Aware Sidebar (Responsive with mobile drawer) */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Top Header Bar ── */}
        <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 px-4 md:px-6 py-2.5">
          <div className="flex items-center justify-between gap-3">

            {/* Left: Mobile Hamburger + Workspace Tab(s) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
                className="md:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                title="Toggle navigation menu"
              >
                <Menu size={18} />
              </button>

              <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800 shadow-inner">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = isActive(tab.to);
                return (
                  <Link
                    key={tab.to}
                    to={tab.to}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? `bg-gradient-to-r ${tab.color} ${tab.activeText} shadow-lg scale-[1.02]`
                        : `${tab.inactiveText} hover:text-white hover:bg-slate-800`
                    }`}
                  >
                    <Icon size={15} />
                    <span>{tab.label}</span>
                    <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-mono ${tab.badgeBg}`}>
                      {tab.badge}
                    </span>
                  </Link>
                );
              })}
              </div>
            </div>

            {/* Right: Upload shortcut + Role badge + User avatar + Logout */}
            <div className="flex items-center gap-2.5">
              {/* Upload EDF — shown for doctor and researcher only */}
              {(role === 'doctor' || role === 'researcher') && (
                <Link
                  to="/upload"
                  className="hidden md:flex btn-ghost text-xs py-1.5 px-3 items-center gap-1.5 border-slate-700 bg-slate-900 hover:bg-slate-800 text-cyan-400"
                  title="Upload EDF/BDF Recording"
                >
                  <Upload size={13} />
                  <span>Upload EDF</span>
                </Link>
              )}

              {/* Role Badge (read-only — fixed from backend, no switching) */}
              <span className={`text-[11px] font-bold px-3 py-1 rounded-full border capitalize ${badge.cls}`}>
                {badge.label}
              </span>

              {/* User Avatar + Logout */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <Link
                  to="/profile"
                  className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 grid place-items-center text-xs font-bold text-cyan-400 hover:border-cyan-500 transition"
                  title={displayName}
                >
                  {initials}
                </Link>
                <button
                  onClick={() => { logout(); nav('/login'); }}
                  title="Sign Out"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>

          </div>
        </header>

        {/* ── Page Content ── */}
        <main className="flex-1 overflow-auto bg-[#0B0F19] text-white">
          <Outlet />
        </main>

      </div>
    </div>
  );
}
