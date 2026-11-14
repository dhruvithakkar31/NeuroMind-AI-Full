// src/App.tsx — Strict Role-Based Route Configuration + BUG-03 Code-Splitting Fix
// Public routes: /, /about, /features, /contact, /login, /signup, /forgot-password
// All other routes require login + correct role via ProtectedRoute
// STRICT RBAC: Each role can ONLY access its own workspace routes.
// BUG-03: All heavy module pages are lazy-loaded with React.lazy() + Suspense
//         to prevent the 5.4MB monolithic bundle.

import { useEffect, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./store/useAuthStore";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Layout from "./components/layout/Layout";

// ── Always-eager: tiny public + auth pages (< 20KB each) ──────────────────
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import Home from "./pages/Home";

// ── Lazy: heavy module pages (code-splitting) ─────────────────────────────
const About         = lazy(() => import("./pages/About"));
const Features      = lazy(() => import("./pages/Features"));
const Contact       = lazy(() => import("./pages/Contact"));
const Dashboard     = lazy(() => import("./pages/Dashboard"));
const Upload        = lazy(() => import("./pages/Upload"));
const Docs          = lazy(() => import("./pages/Docs"));
const Settings      = lazy(() => import("./pages/Settings"));
const Profile       = lazy(() => import("./pages/Profile"));
const Preprocessing = lazy(() => import("./pages/Preprocessing"));

// Doctor / Patient portals
const DoctorPortal  = lazy(() => import("./pages/doctor/DoctorPortal"));
const PatientPortal = lazy(() => import("./pages/patient/PatientPortal"));

// Admin Control Center
const AdminDashboard      = lazy(() => import("./pages/admin/AdminDashboard"));
const ApprovalCenter      = lazy(() => import("./pages/admin/ApprovalCenter"));
const UserManagement      = lazy(() => import("./pages/admin/UserManagement"));
const RolePermissions     = lazy(() => import("./pages/admin/RolePermissions"));
const AdminNotifications  = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminAuditLogs      = lazy(() => import("./pages/admin/AdminAuditLogs"));
const SystemMonitoring    = lazy(() => import("./pages/admin/SystemMonitoring"));
const PlatformSettings    = lazy(() => import("./pages/admin/PlatformSettings"));

// Research / Clinical Modules (heavy — Plotly etc. kept separate)
const CommandCenter    = lazy(() => import("./pages/modules/CommandCenter"));
const Experiments      = lazy(() => import("./pages/Experiments"));
const SSLLab           = lazy(() => import("./pages/SSLLab"));
const AutoML           = lazy(() => import("./pages/AutoML"));
const Embeddings       = lazy(() => import("./pages/Embeddings"));
const SimilaritySearch = lazy(() => import("./pages/SimilaritySearch"));
const ResearchAgent    = lazy(() => import("./pages/ResearchAgent"));
const ModelHub         = lazy(() => import("./pages/ModelHub"));
const Citations        = lazy(() => import("./pages/Citations"));
const Orchestration    = lazy(() => import("./pages/Orchestration"));
const WorkflowLibrary  = lazy(() => import("./pages/WorkflowLibrary"));
const DigitalTwin      = lazy(() => import("./pages/DigitalTwin"));

// Neuroscience modules
import {
  M01, M02, M03, M05, M06, M07, M08, M10,
  M12, M13, M14, M16, M17, M18, M21, M22,
  M25, M31, M34, M35, M36, M37, M40,
  RecordingsList,
} from "./pages/modules/AllModules";

// ── Global loading fallback ───────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="min-h-screen bg-[#080c14] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-500">Loading module…</p>
      </div>
    </div>
  );
}

function Lazy({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

/** After login, redirect user to their role's home workspace */
function RoleRedirect() {
  const { user } = useAuth();
  const role = (user?.role || "").toLowerCase();
  if (role === "doctor")     return <Navigate to="/doctor/dashboard"   replace />;
  if (role === "patient")    return <Navigate to="/patient/dashboard"  replace />;
  if (role === "admin")      return <Navigate to="/admin/dashboard"    replace />;
  if (role === "researcher") return <Navigate to="/research/dashboard" replace />;
  return                            <Navigate to="/login"             replace />;
}

export default function App() {
  const init = useAuth((s) => s.init);
  useEffect(() => { init(); }, [init]);

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>

        {/* ══════════════════════════════════════════════════
            PUBLIC PAGES — No login required
        ══════════════════════════════════════════════════ */}
        <Route path="/"                element={<Home />} />
        <Route path="/about"           element={<Lazy><About /></Lazy>} />
        <Route path="/features"        element={<Lazy><Features /></Lazy>} />
        <Route path="/contact"         element={<Lazy><Contact /></Lazy>} />
        <Route path="/login"           element={<Login />} />
        <Route path="/signup"          element={<Signup />} />
        <Route path="/register"        element={<Signup />} />
        <Route path="/forgot-password" element={<Login />} />

        {/* ══════════════════════════════════════════════════
            AUTHENTICATED APP — Requires login (Layout wrapper)
        ══════════════════════════════════════════════════ */}
        <Route element={<Layout />}>

          {/* Smart role-based redirect */}
          <Route path="/home" element={<RoleRedirect />} />

          {/* ───────────────────────────────────────────────
              DOCTOR WORKSPACE — Doctor-only portal & reports
          ─────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={["doctor"]} />}>
            <Route path="/doctor"             element={<Lazy><DoctorPortal /></Lazy>} />
            <Route path="/doctor/dashboard"   element={<Lazy><DoctorPortal /></Lazy>} />
            <Route path="/report"             element={<M10 />} />
          </Route>

          {/* ───────────────────────────────────────────────
              PATIENT WORKSPACE — Patients ONLY
              Personal dashboard, own records, appointments
          ─────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
            <Route path="/patient"            element={<Lazy><PatientPortal /></Lazy>} />
            <Route path="/patient/dashboard"  element={<Lazy><PatientPortal /></Lazy>} />
          </Route>

          {/* ───────────────────────────────────────────────
              SHARED CLINICAL + RESEARCH — Doctor & Researcher
              Signal analysis, neuroscience modules used by both
          ─────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={["doctor", "researcher"]} />}>
            <Route path="/brain-map"          element={<M01 />} />
            <Route path="/sleep"              element={<M02 />} />
            <Route path="/frequency"          element={<M03 />} />
            <Route path="/anomaly"            element={<M05 />} />
            <Route path="/xai"                element={<M06 />} />
            <Route path="/robot"              element={<M08 />} />
            <Route path="/neurofeedback"      element={<M16 />} />
            <Route path="/connectivity"       element={<M17 />} />
            <Route path="/source-localization" element={<M18 />} />
            <Route path="/erp"                element={<M25 />} />
            <Route path="/digital-twin"       element={<Lazy><DigitalTwin /></Lazy>} />
            {/* Legacy live routes → digital twin */}
            <Route path="/live"               element={<Navigate to="/digital-twin" replace />} />
            <Route path="/live-eeg"           element={<Navigate to="/digital-twin" replace />} />
            <Route path="/live-ecg"           element={<Navigate to="/digital-twin" replace />} />
            <Route path="/signal"             element={<M01 />} />
            <Route path="/predict"            element={<M06 />} />
            <Route path="/compare"            element={<M10 />} />
          </Route>

          {/* ───────────────────────────────────────────────
              RESEARCH LAB — Researchers ONLY
              Datasets, experiments, ML, statistics, outputs
          ─────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={["researcher"]} />}>
            <Route path="/research/dashboard" element={<Lazy><Dashboard /></Lazy>} />
            <Route path="/dashboard"          element={<Navigate to="/research/dashboard" replace />} />
            <Route path="/experiments"        element={<Lazy><Experiments /></Lazy>} />
            <Route path="/datasets"           element={<M12 />} />
            <Route path="/automl"             element={<Lazy><AutoML /></Lazy>} />
            <Route path="/hypothesis"         element={<M21 />} />
            <Route path="/statistics"         element={<M22 />} />
            <Route path="/ssl"                element={<Lazy><SSLLab /></Lazy>} />
            <Route path="/embeddings"         element={<Lazy><Embeddings /></Lazy>} />
            <Route path="/similarity"         element={<Lazy><SimilaritySearch /></Lazy>} />
            <Route path="/research-agent"     element={<Lazy><ResearchAgent /></Lazy>} />
            <Route path="/orchestration"      element={<Lazy><Orchestration /></Lazy>} />
            <Route path="/federated"          element={<M31 />} />
            <Route path="/brain-timeline"     element={<M34 />} />
            <Route path="/reproducibility"    element={<M35 />} />
            <Route path="/model-hub"          element={<Lazy><ModelHub /></Lazy>} />
            <Route path="/citations"          element={<Lazy><Citations /></Lazy>} />
            <Route path="/workspace"          element={<Lazy><WorkflowLibrary /></Lazy>} />
            <Route path="/command-center"     element={<Lazy><CommandCenter /></Lazy>} />
          </Route>

          {/* ───────────────────────────────────────────────
              ADMIN WORKSPACE — Complete Admin Control Center
          ─────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin"                element={<Lazy><AdminDashboard /></Lazy>} />
            <Route path="/admin/dashboard"      element={<Lazy><AdminDashboard /></Lazy>} />
            <Route path="/admin/approvals"      element={<Lazy><ApprovalCenter /></Lazy>} />
            <Route path="/admin/users"          element={<Lazy><UserManagement /></Lazy>} />
            <Route path="/admin/roles"          element={<Lazy><RolePermissions /></Lazy>} />
            <Route path="/admin/notifications"  element={<Lazy><AdminNotifications /></Lazy>} />
            <Route path="/admin/audit-logs"     element={<Lazy><AdminAuditLogs /></Lazy>} />
            <Route path="/admin/system"         element={<Lazy><SystemMonitoring /></Lazy>} />
            <Route path="/admin/settings"       element={<Lazy><PlatformSettings /></Lazy>} />

            {/* Platform technical modules */}
            <Route path="/audit"                element={<Lazy><AdminAuditLogs /></Lazy>} />
            <Route path="/audit-full"           element={<M40 />} />
            <Route path="/api-gateway"          element={<M36 />} />
            <Route path="/plugins"              element={<M37 />} />
            <Route path="/jobs"                 element={<M13 />} />
          </Route>

          {/* ───────────────────────────────────────────────
              SHARED — Any authenticated user (any role)
              Upload (doctor/researcher only enforced by backend),
              profile, settings, docs, recordings
          ─────────────────────────────────────────────── */}
          <Route element={<ProtectedRoute />}>
            <Route path="/upload"        element={<Lazy><Upload /></Lazy>} />
            <Route path="/recordings"    element={<RecordingsList />} />
            <Route path="/documentation" element={<Lazy><Docs /></Lazy>} />
            <Route path="/settings"      element={<Lazy><Settings /></Lazy>} />
            <Route path="/profile"       element={<Lazy><Profile /></Lazy>} />
            <Route path="/preprocessing" element={<Lazy><Preprocessing /></Lazy>} />
          </Route>

        </Route>

        {/* Catch-all: redirect unknown URLs to public home */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}
