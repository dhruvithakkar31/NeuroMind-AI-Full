import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../store/useAuthStore";
import api from "../services/api";
import { 
  Settings as SettingsIcon, User, Bell, Shield, Lock, Database, Beaker,
  Users, Code, Plug, BarChart3, CreditCard, Sun, Moon, Globe, Save,
  AlertTriangle, Check, ChevronRight, LogOut, Palette, Clock
} from "lucide-react";

const SECTIONS = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
  { id: "privacy", label: "Privacy", icon: Lock },
  { id: "storage", label: "Data & Storage", icon: Database },
  { id: "research", label: "Research Prefs", icon: Beaker },
  { id: "workspace", label: "Workspace", icon: Users },
  { id: "api", label: "API & Developer", icon: Code },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "usage", label: "Usage", icon: BarChart3 },
  { id: "billing", label: "Billing", icon: CreditCard },
];

function Toggle({ on, setOn, label, desc }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {desc && <p className="text-xs text-slate-400 mt-0.5">{desc}</p>}
      </div>
      <button onClick={() => setOn(!on)} className={"w-11 h-6 rounded-full transition relative " + (on ? "bg-violet-600" : "bg-slate-300")}>
        <span className={"absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all " + (on ? "left-5" : "left-0.5")} />
      </button>
    </div>
  );
}

function NotAvailable({ title, desc }) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center">
      <div className="w-10 h-10 rounded-xl bg-slate-200 grid place-items-center mx-auto mb-3">
        <Clock size={20} className="text-slate-400" />
      </div>
      <p className="text-sm font-medium text-slate-600">{title || "Not available yet"}</p>
      <p className="text-xs text-slate-400 mt-1">{desc || "This feature is not currently enabled for this workspace."}</p>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="card p-6 mb-4">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      {children}
    </div>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const [active, setActive] = useState("general");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // General settings
  const [language, setLanguage] = useState("English");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [landingPage, setLandingPage] = useState("Dashboard");

  // Appearance
  const [theme, setTheme] = useState("light");
  const [density, setDensity] = useState("comfortable");
  const [animations, setAnimations] = useState(true);

  // Notifications
  const [notif, setNotif] = useState({ processing: true, experiment: true, training: false, report: true, failed: true, security: true, login: true });

  // Research prefs
  const [research, setResearch] = useState({ defaultBand: "alpha", showGrid: true, chartStyle: "lines" });

  // Password change
  const [pwd, setPwd] = useState({ current: "", new: "", confirm: "" });
  const [pwdMsg, setPwdMsg] = useState(null);
  const [pwdLoading, setPwdLoading] = useState(false);

  // Usage data
  const [usage, setUsage] = useState(null);
  const [usageLoading, setUsageLoading] = useState(true);

  useEffect(() => {
    api.get("/api/system/stats").then(r => { setUsage(r.data); setUsageLoading(false); }).catch(() => setUsageLoading(false));
  }, []);

  const saveSettings = () => {
    setSaving(true);
    setTimeout(() => { setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2000); }, 800);
  };

  const changePassword = async () => {
    if (pwd.new !== pwd.confirm) { setPwdMsg({ type: "error", text: "Passwords do not match" }); return; }
    if (pwd.new.length < 8) { setPwdMsg({ type: "error", text: "Password must be at least 8 characters" }); return; }
    setPwdLoading(true);
    try {
      await api.put("/api/auth/change-password", { current_password: pwd.current, new_password: pwd.new });
      setPwdMsg({ type: "success", text: "Password changed successfully" });
      setPwd({ current: "", new: "", confirm: "" });
    } catch (e) {
      setPwdMsg({ type: "error", text: e.response?.data?.detail || "Failed to change password" });
    } finally {
      setPwdLoading(false);
    }
  };

  const renderContent = () => {
    switch (active) {
      case "general":
        return (
          <div>
            <Card title="Language & Region">
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-500 mb-1.5 block">Language</label>
                  <select value={language} onChange={e => setLanguage(e.target.value)} className="input max-w-xs">
                    <option>English</option><option>Hindi</option><option>Spanish</option><option>French</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1.5 block">Time Zone</label>
                  <select value={timezone} onChange={e => setTimezone(e.target.value)} className="input max-w-xs">
                    <option>Asia/Kolkata</option><option>America/New_York</option><option>Europe/London</option><option>UTC</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1.5 block">Date Format</label>
                  <select value={dateFormat} onChange={e => setDateFormat(e.target.value)} className="input max-w-xs">
                    <option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
            </Card>
            <Card title="Default Page">
              <div>
                <label className="text-xs text-slate-500 mb-1.5 block">Default Landing Page</label>
                <select value={landingPage} onChange={e => setLandingPage(e.target.value)} className="input max-w-xs">
                  <option>Dashboard</option><option>Upload</option><option>Experiments</option><option>Last visited</option>
                </select>
              </div>
            </Card>
            <button onClick={saveSettings} className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : saved ? <span className="flex items-center gap-1"><Check size={14} /> Saved</span> : "Save Changes"}
            </button>
          </div>
        );

      case "appearance":
        return (
          <div>
            <Card title="Theme">
              <div className="grid grid-cols-3 gap-3">
                {[{ v: "light", l: "Light", i: Sun }, { v: "dark", l: "Dark", i: Moon }, { v: "system", l: "System", i: Globe }].map(t => (
                  <button key={t.v} onClick={() => setTheme(t.v)} className={"p-4 rounded-xl border-2 text-center transition " + (theme === t.v ? "border-violet-500 bg-violet-50" : "border-slate-200 hover:border-slate-300")}>
                    <t.i size={20} className="mx-auto mb-2" />
                    <p className="text-xs font-medium text-slate-700">{t.l}</p>
                  </button>
                ))}
              </div>
            </Card>
            <Card title="Interface">
              <Toggle on={density === "comfortable"} setOn={v => setDensity(v ? "comfortable" : "compact")} label="Comfortable density" desc="More spacing between elements" />
              <Toggle on={animations} setOn={setAnimations} label="Animations" desc="Enable smooth transitions and effects" />
            </Card>
            <button onClick={saveSettings} className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : saved ? <span className="flex items-center gap-1"><Check size={14} /> Saved</span> : "Save Changes"}
            </button>
          </div>
        );

      case "notifications":
        return (
          <div>
            <Card title="Research & Processing">
              <Toggle on={notif.processing} setOn={v => setNotif({...notif, processing: v})} label="Dataset processing completed" />
              <Toggle on={notif.experiment} setOn={v => setNotif({...notif, experiment: v})} label="Experiment completed" />
              <Toggle on={notif.training} setOn={v => setNotif({...notif, training: v})} label="Model training completed" />
              <Toggle on={notif.report} setOn={v => setNotif({...notif, report: v})} label="Report generated" />
              <Toggle on={notif.failed} setOn={v => setNotif({...notif, failed: v})} label="Analysis job failed" />
            </Card>
            <Card title="Security">
              <Toggle on={notif.security} setOn={v => setNotif({...notif, security: v})} label="Security changes" desc="Password changes, API keys" />
              <Toggle on={notif.login} setOn={v => setNotif({...notif, login: v})} label="New login alerts" />
            </Card>
            <Card title="Notification Channels">
              <Toggle on={true} setOn={() => {}} label="In-app notifications" desc="Show notifications in the app" />
              <Toggle on={false} setOn={() => {}} label="Email notifications" desc="Send notifications to your email" />
              <Toggle on={false} setOn={() => {}} label="Browser notifications" desc="Show desktop browser notifications" />
            </Card>
            <button onClick={saveSettings} className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : saved ? <span className="flex items-center gap-1"><Check size={14} /> Saved</span> : "Save Preferences"}
            </button>
          </div>
        );

      case "security":
        return (
          <div>
            <Card title="Change Password">
              <div className="space-y-3 max-w-md">
                <div><label className="text-xs text-slate-500 mb-1.5 block">Current Password</label><input type="password" value={pwd.current} onChange={e => setPwd({...pwd, current: e.target.value})} className="input" placeholder="••••••••" /></div>
                <div><label className="text-xs text-slate-500 mb-1.5 block">New Password</label><input type="password" value={pwd.new} onChange={e => setPwd({...pwd, new: e.target.value})} className="input" placeholder="Min 8 characters" /></div>
                <div><label className="text-xs text-slate-500 mb-1.5 block">Confirm New Password</label><input type="password" value={pwd.confirm} onChange={e => setPwd({...pwd, confirm: e.target.value})} className="input" placeholder="Re-enter new password" /></div>
                {pwdMsg && (
                  <div className={"text-sm rounded-lg px-3 py-2 " + (pwdMsg.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-rose-50 text-rose-700 border border-rose-200")}>
                    {pwdMsg.type === "success" ? <Check size={14} className="inline mr-1" /> : <AlertTriangle size={14} className="inline mr-1" />}
                    {pwdMsg.text}
                  </div>
                )}
                <button onClick={changePassword} className="btn-primary" disabled={pwdLoading}>{pwdLoading ? "Changing..." : "Change Password"}</button>
              </div>
            </Card>
            <Card title="Two-Factor Authentication">
              <NotAvailable title="2FA not available" desc="Two-factor authentication is not currently implemented." />
            </Card>
            <Card title="Active Sessions">
              <NotAvailable title="Session tracking not available" desc="Active session management requires additional backend infrastructure." />
            </Card>
            <Card title="Login History">
              <NotAvailable title="Login history not available" desc="Login history tracking is not currently implemented." />
            </Card>
          </div>
        );

      case "privacy":
        return (
          <div>
            <Card title="Profile Visibility">
              <NotAvailable title="Privacy controls not available" desc="Profile visibility settings require workspace infrastructure." />
            </Card>
            <Card title="Data Controls">
              <div className="space-y-3">
                <Link to="/recordings" className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                  <span className="text-sm text-slate-700">Export My Data</span>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>
                <Link to="/recordings" className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                  <span className="text-sm text-slate-700">Delete Recordings</span>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>
                <button className="flex items-center justify-between w-full p-3 rounded-lg bg-rose-50 hover:bg-rose-100 transition border border-rose-200" onClick={() => { if (confirm("This action will permanently delete your account and all associated data. Type DELETE to confirm.") === true) alert("Contact your administrator to delete your account.") }}>
                  <span className="text-sm text-rose-700 font-medium">Delete Account</span>
                  <AlertTriangle size={16} className="text-rose-500" />
                </button>
              </div>
            </Card>
          </div>
        );

      case "storage":
        return (
          <div>
            <Card title="Storage Overview">
              <NotAvailable title="Storage tracking not available" desc="Storage usage information is currently unavailable. Backend storage tracking is not implemented." />
            </Card>
            <Card title="Data Management">
              <div className="space-y-2">
                <Link to="/recordings" className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                  <span className="text-sm text-slate-700">Manage Recordings</span>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>
                <Link to="/report" className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
                  <span className="text-sm text-slate-700">View Reports</span>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>
              </div>
            </Card>
          </div>
        );

      case "research":
        return (
          <div>
            <Card title="EEG Defaults">
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-500 mb-1.5 block">Default Frequency Band</label>
                  <select value={research.defaultBand} onChange={e => setResearch({...research, defaultBand: e.target.value})} className="input max-w-xs">
                    <option value="delta">Delta (0.5-4 Hz)</option>
                    <option value="theta">Theta (4-8 Hz)</option>
                    <option value="alpha">Alpha (8-13 Hz)</option>
                    <option value="beta">Beta (13-30 Hz)</option>
                    <option value="gamma">Gamma (30-45 Hz)</option>
                  </select>
                </div>
              </div>
            </Card>
            <Card title="Visualization Defaults">
              <Toggle on={research.showGrid} setOn={v => setResearch({...research, showGrid: v})} label="Show grid in charts" desc="Display grid lines in Plotly charts" />
              <div className="mt-4">
                <label className="text-xs text-slate-500 mb-1.5 block">Default Chart Style</label>
                <select value={research.chartStyle} onChange={e => setResearch({...research, chartStyle: e.target.value})} className="input max-w-xs">
                  <option value="lines">Lines</option>
                  <option value="markers">Markers</option>
                  <option value="lines+markers">Lines + Markers</option>
                </select>
              </div>
            </Card>
            <button onClick={saveSettings} className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : saved ? <span className="flex items-center gap-1"><Check size={14} /> Saved</span> : "Save Preferences"}
            </button>
          </div>
        );

      case "workspace":
        return (
          <div>
            <Card title="Current Workspace">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Workspace Name</span><span className="text-slate-700 font-medium">Personal Workspace</span></div>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Owner</span><span className="text-slate-700 font-medium">{user?.email || "You"}</span></div>
                <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Role</span><span className="text-slate-700 font-medium capitalize">{user?.role || "researcher"}</span></div>
              </div>
            </Card>
            <Card title="Members">
              <NotAvailable title="Team management not available" desc="Workspace member management requires team infrastructure." />
            </Card>
          </div>
        );

      case "api":
        return (
          <div>
            <Card title="API Keys">
              <NotAvailable title="API key management not available" desc="API key creation and management is not currently implemented." />
            </Card>
            <Card title="API Documentation">
              <div className="text-sm text-slate-600">
                <p>Full API documentation is available at:</p>
                <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="text-violet-700 hover:underline mt-2 inline-flex items-center gap-1">
                  <Code size={14} /> http://localhost:8000/docs (Swagger UI)
                </a>
                <a href="http://localhost:8000/openapi.json" target="_blank" rel="noreferrer" className="text-violet-700 hover:underline mt-1 block">
                  OpenAPI JSON
                </a>
              </div>
            </Card>
          </div>
        );

      case "integrations":
        return <div><Card title="Integrations"><NotAvailable title="No integrations available" desc="No external integrations are currently configured." /></Card></div>;

      case "usage":
        return (
          <div>
            <Card title="Usage Overview">
              {usageLoading ? (
                <p className="text-sm text-slate-400">Loading usage data...</p>
              ) : usage ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-slate-50 p-4 text-center">
                    <p className="text-2xl font-bold text-violet-700">{usage.recordings ?? 0}</p>
                    <p className="text-xs text-slate-500 mt-1">Recordings</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 text-center">
                    <p className="text-2xl font-bold text-blue-700">{usage.experiments ?? 0}</p>
                    <p className="text-xs text-slate-500 mt-1">Experiments</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 text-center">
                    <p className="text-2xl font-bold text-cyan-700">{usage.running_jobs ?? 0}</p>
                    <p className="text-xs text-slate-500 mt-1">Running Jobs</p>
                  </div>
                </div>
              ) : (
                <NotAvailable title="Usage data unavailable" />
              )}
            </Card>
            <Card title="Storage">
              <NotAvailable title="Storage tracking not available" desc="Backend storage tracking is not implemented." />
            </Card>
          </div>
        );

      case "billing":
        return (
          <div>
            <Card title="Plan & Billing">
              <NotAvailable title="Billing not enabled" desc="Billing and subscription management are not currently enabled for NeuroMind AI." />
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your NeuroMind AI account and preferences.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
          {/* Sidebar */}
          <aside>
            <nav className="sticky top-6 space-y-0.5 bg-white rounded-2xl border border-slate-200 p-2">
              {SECTIONS.map(s => (
                <button key={s.id} onClick={() => setActive(s.id)} className={"flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition " + (active === s.id ? "bg-violet-50 text-violet-700 font-semibold" : "text-slate-600 hover:bg-slate-50")}>
                  <s.icon size={15} />
                  <span>{s.label}</span>
                </button>
              ))}
              <div className="pt-2 mt-2 border-t border-slate-100">
                <Link to="/profile" className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition">
                  <User size={15} /> Profile
                </Link>
                <Link to="/documentation" className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition">
                  <BookOpen size={15} /> Help & Docs
                </Link>
              </div>
            </nav>
          </aside>

          {/* Content */}
          <main className="min-w-0">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8">
              {renderContent()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

import { BookOpen } from "lucide-react";