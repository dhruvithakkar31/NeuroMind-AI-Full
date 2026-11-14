// src/components/layout/Sidebar.tsx
// Role-aware sidebar: shows ONLY sections relevant to the logged-in user's role.
// Doctor → Clinical modules only
// Patient → Personal health hub only
// Researcher → Research + AI lab modules (/research/dashboard)
// Admin → Complete 10-Item Enterprise Admin Control Center

import React, { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  Brain, LayoutDashboard, Upload, Database, Waves, Moon,
  Radio, AlertTriangle, Sparkles, Beaker, Bot, Users, FileText,
  Cpu, BookOpen, Settings, LogOut, Stethoscope, HeartPulse,
  ChevronDown, ChevronRight, Search, Activity, Lock, Globe,
  ShieldCheck, FlaskConical, User, Calendar, Bell, Heart,
  Layers, BarChart2, Network, Microscope, Zap, Archive,
  ScrollText, Link2, Workflow, Briefcase, Terminal, Shield,
  Server, AlertOctagon, Key, ClipboardList, UserCheck, Sliders, X
} from 'lucide-react';
import { useAuth } from '../../store/useAuthStore';
import { Logo } from '../Logo';

// ─── Type definitions ──────────────────────────────────────────────────────────
interface NavItem  { to: string; label: string; icon: React.ElementType; }
interface Section  { id: string; title: string; items: NavItem[]; }

// ─── DOCTOR SUITE sidebar sections ────────────────────────────────────────────
const DOCTOR_SECTIONS: Section[] = [
  {
    id: 'patients',
    title: 'Patient Management',
    items: [
      { to: '/doctor',       label: 'Patient Directory',         icon: Users },
      { to: '/recordings',   label: 'Recordings Database',       icon: Database },
      { to: '/upload',       label: 'Upload EDF / BDF',          icon: Upload },
    ],
  },
  {
    id: 'signals',
    title: 'Signal Analysis',
    items: [
      { to: '/preprocessing',label: 'Signal Preprocessing',      icon: Sliders },
      { to: '/brain-map',    label: 'EEG Signal Viewer',         icon: Brain },
      { to: '/frequency',    label: 'Frequency FFT',             icon: Waves },
      { to: '/sleep',        label: 'Sleep Staging',             icon: Moon },
      { to: '/digital-twin', label: 'Live Telemetry',            icon: Radio },
      { to: '/anomaly',      label: 'Anomaly Detector',          icon: AlertTriangle },
      { to: '/connectivity', label: 'Brain Connectivity',        icon: Network },
      { to: '/erp',          label: 'Evoked Potentials (ERP)',   icon: Activity },
    ],
  },
  {
    id: 'clinical_ai',
    title: 'Clinical AI',
    items: [
      { to: '/xai',          label: 'Explainable AI (XAI)',      icon: Sparkles },
      { to: '/neurofeedback',label: 'Neurofeedback',             icon: Zap },
      { to: '/robot',        label: 'Brain-Robot BCI',           icon: Bot },
    ],
  },
  {
    id: 'reports',
    title: 'Reports & Workflow',
    items: [
      { to: '/report',       label: 'Clinical PDF Report',       icon: FileText },
      { to: '/profile',      label: 'My Profile',                icon: User },
      { to: '/settings',     label: 'Settings',                  icon: Settings },
    ],
  },
];

// ─── PATIENT HUB sidebar sections ─────────────────────────────────────────────
const PATIENT_SECTIONS: Section[] = [
  {
    id: 'my_health',
    title: 'My Health & Vitals',
    items: [
      { to: '/patient',                         label: 'Vitality Dashboard',   icon: Heart },
      { to: '/patient?tab=therapist',           label: 'AI Neuro-Therapist',   icon: Sparkles },
      { to: '/patient?tab=soundscapes',         label: 'Brain Soundscapes',    icon: Waves },
      { to: '/profile',                         label: 'My Profile',           icon: User },
    ],
  },
  {
    id: 'my_reports',
    title: 'Clinical Orders',
    items: [
      { to: '/patient?tab=prescriptions',       label: 'My Prescriptions',     icon: FileText },
      { to: '/recordings',                      label: 'My EEG Records',       icon: Brain },
    ],
  },
  {
    id: 'account',
    title: 'Account & Support',
    items: [
      { to: '/documentation',                   label: 'Documentation & Help', icon: BookOpen },
      { to: '/settings',                        label: 'Settings & Privacy',   icon: Settings },
    ],
  },
];

// ─── RESEARCH LAB sidebar sections ────────────────────────────────────────────
const RESEARCHER_SECTIONS: Section[] = [
  {
    id: 'overview',
    title: 'Overview',
    items: [
      { to: '/research/dashboard', label: 'Research Dashboard',  icon: LayoutDashboard },
    ],
  },
  {
    id: 'data',
    title: 'Data & Recordings',
    items: [
      { to: '/preprocessing',      label: 'Signal Preprocessing',      icon: Sliders },
      { to: '/datasets',     label: 'EEG Datasets',              icon: Database },
      { to: '/upload',       label: 'Upload EDF / BDF',          icon: Upload },
      { to: '/recordings',   label: 'Recordings Database',       icon: Archive },
    ],
  },
  {
    id: 'ai_models',
    title: 'AI & Model Development',
    items: [
      { to: '/automl',       label: 'AutoML Classifiers',        icon: Beaker },
      { to: '/model-hub',    label: 'Model Hub',                 icon: Cpu },
      { to: '/experiments',  label: 'Experiments',               icon: FlaskConical },
      { to: '/xai',          label: 'Explainable AI (XAI)',      icon: Sparkles },
      { to: '/ssl',          label: 'Self-Supervised Learning',  icon: Layers },
      { to: '/embeddings',   label: 'Embeddings & Similarity',   icon: Network },
    ],
  },
  {
    id: 'research',
    title: 'Research & Statistics',
    items: [
      { to: '/hypothesis',         label: 'Hypothesis Engine',         icon: Microscope },
      { to: '/statistics',         label: 'Stats & Analytics',         icon: BarChart2 },
      { to: '/connectivity',       label: 'Brain Connectivity',        icon: Network },
      { to: '/source-localization',label: 'Source Localization',       icon: Brain },
      { to: '/erp',                label: 'ERP Analysis',              icon: Activity },
      { to: '/sleep',              label: 'Sleep Staging Research',    icon: Moon },
      { to: '/anomaly',            label: 'Anomaly Detection',         icon: AlertTriangle },
      { to: '/reproducibility',    label: 'Reproducibility & History', icon: ScrollText },
    ],
  },
  {
    id: 'neurotech',
    title: 'Neurotechnology',
    items: [
      { to: '/robot',        label: 'Brain-Robot BCI',            icon: Bot },
      { to: '/neurofeedback',label: 'Neurofeedback Experiments',  icon: Zap },
      { to: '/digital-twin', label: 'Live EEG Replay',           icon: Radio },
      { to: '/federated',    label: 'Federated Learning',         icon: Lock },
      { to: '/workspace',    label: 'Collaborative Space',        icon: Users },
    ],
  },
  {
    id: 'outputs',
    title: 'Research Outputs',
    items: [
      { to: '/citations',      label: 'Citations Manager',        icon: BookOpen },
      { to: '/research-agent', label: 'Research Orchestrator',   icon: Workflow },
      { to: '/orchestration',  label: 'Job Center',              icon: Briefcase },
      { to: '/documentation',  label: 'Documentation',           icon: FileText },
      { to: '/profile',        label: 'My Profile',              icon: User },
      { to: '/settings',       label: 'Settings',                icon: Settings },
    ],
  },
];

// ─── ADMIN CONTROL CENTER sidebar sections (10 Exact Modules) ─────────────────
const ADMIN_SECTIONS: Section[] = [
  {
    id: 'control_center',
    title: 'Admin Control Center',
    items: [
      { to: '/admin/dashboard',     label: '1. Admin Dashboard',       icon: LayoutDashboard },
      { to: '/admin/approvals',     label: '2. Approval Center',       icon: UserCheck },
      { to: '/admin/users',         label: '3. User Management',       icon: Users },
      { to: '/admin/roles',         label: '4. Role & Permissions',    icon: Key },
      { to: '/admin/notifications', label: '5. Notifications',         icon: Bell },
      { to: '/admin/audit-logs',    label: '6. Audit Logs',            icon: ScrollText },
      { to: '/admin/system',        label: '7. System Monitoring',     icon: Server },
      { to: '/admin/settings',      label: '8. Platform Settings',     icon: Sliders },
      { to: '/profile',             label: '9. My Profile',            icon: User },
    ],
  },
  {
    id: 'platform_infra',
    title: 'Platform Infrastructure',
    items: [
      { to: '/api-gateway',         label: 'API Gateway',              icon: Globe },
      { to: '/jobs',                label: 'Jobs & Tasks',             icon: Terminal },
      { to: '/plugins',             label: 'Integrations & Plugins',   icon: Link2 },
    ],
  },
];

// ─── Role config map ───────────────────────────────────────────────────────────
const ROLE_CONFIG: Record<string, {
  sections: Section[];
  headerLabel: string;
  headerIcon: React.ElementType;
  headerColor: string;
  badgeColor: string;
  badgeText: string;
}> = {
  doctor: {
    sections: DOCTOR_SECTIONS,
    headerLabel: 'Doctor Clinical Suite',
    headerIcon: Stethoscope,
    headerColor: 'text-purple-400',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    badgeText: 'Doctor',
  },
  patient: {
    sections: PATIENT_SECTIONS,
    headerLabel: 'Patient Wellness Hub',
    headerIcon: HeartPulse,
    headerColor: 'text-cyan-400',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    badgeText: 'Patient',
  },
  researcher: {
    sections: RESEARCHER_SECTIONS,
    headerLabel: 'Research Lab',
    headerIcon: FlaskConical,
    headerColor: 'text-blue-400',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    badgeText: 'Researcher',
  },
  admin: {
    sections: ADMIN_SECTIONS,
    headerLabel: 'Admin Control Center',
    headerIcon: ShieldCheck,
    headerColor: 'text-amber-400',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    badgeText: 'Super Admin',
  },
};

// ─── Sidebar component ─────────────────────────────────────────────────────────
interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const [filterQuery, setFilterQuery] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const role = (user?.role || '').toLowerCase() || 'patient';
  const config = ROLE_CONFIG[role] || ROLE_CONFIG.patient;
  const { sections, headerLabel, headerIcon: HeaderIcon, headerColor, badgeColor, badgeText } = config;

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isSectionOpen = (id: string) =>
    filterQuery ? true : (openSections[id] ?? true);

  const displayName = user?.full_name || user?.email || 'User';
  const initials    = displayName[0]?.toUpperCase() ?? 'U';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden animate-fade-in"
          onClick={onClose}
        />
      )}

      <aside
        className={`w-64 shrink-0 h-screen bg-[#0B0F19] border-r border-slate-800 flex flex-col z-50 transition-transform duration-300 ${
          mobileOpen
            ? 'fixed inset-y-0 left-0 translate-x-0 shadow-2xl'
            : 'hidden md:flex sticky top-0'
        }`}
      >

        {/* ── Brand Header ── */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <Link to="/" onClick={onClose}>
            <Logo size={32} showBadge={false} />
          </Link>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 text-[10px] font-bold ${headerColor}`}>
              <HeaderIcon size={13} />
              <span className="truncate max-w-[90px]">{headerLabel}</span>
            </div>
            {/* Close button on mobile */}
            <button
              onClick={onClose}
              className="md:hidden p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Close menu"
            >
              <X size={16} />
            </button>
          </div>
        </div>

      {/* ── Role Badge (read-only) ── */}
      <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Workspace</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${badgeColor}`}>
          {badgeText} Mode
        </span>
      </div>

      {/* ── Module Search ── */}
      <div className="px-3 pt-3 pb-1">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search modules..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-2 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* ── Navigation Sections ── */}
      <nav className="flex-1 px-3 py-2 space-y-2 overflow-y-auto">
        {sections.map((sec) => {
          const filteredItems = sec.items.filter((item) =>
            item.label.toLowerCase().includes(filterQuery.toLowerCase())
          );
          if (filterQuery && filteredItems.length === 0) return null;

          const isOpen = isSectionOpen(sec.id);

          return (
            <div key={sec.id} className="pt-1">
              <button
                type="button"
                onClick={() => toggleSection(sec.id)}
                className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-300 transition"
              >
                <span>{sec.title}</span>
                {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>

              {isOpen && (
                <div className="space-y-0.5 mt-1 pl-1">
                  {filteredItems.map((item) => (
                    <NavLink
                      key={`${item.to}-${item.label}`}
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition ${
                          isActive
                            ? 'bg-slate-800 text-cyan-400 font-bold border-l-2 border-cyan-400'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                        }`
                      }
                    >
                      <item.icon size={13} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── Footer: User info + Logout ── */}
      <div className="p-3 border-t border-slate-800 flex items-center justify-between bg-slate-900/60">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 grid place-items-center text-xs font-bold text-cyan-400 shrink-0">
            {initials}
          </div>
          <div className="truncate text-left">
            <p className="text-xs font-bold text-white truncate">{displayName}</p>
            <p className={`text-[10px] truncate capitalize font-semibold ${headerColor}`}>{badgeText}</p>
          </div>
        </div>

        <button
          onClick={() => { logout(); nav('/login'); }}
          title="Sign Out"
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
        >
          <LogOut size={15} />
        </button>
      </div>

    </aside>
    </>
  );
}
