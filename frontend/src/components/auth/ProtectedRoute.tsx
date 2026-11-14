// src/components/auth/ProtectedRoute.tsx
// Route guard: blocks unauthenticated and unauthorized access.
// Never briefly renders unauthorized content — shows loading spinner until auth is verified.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../store/useAuthStore';

interface Props {
  /** Roles allowed to access these routes. If omitted/empty, any authenticated user passes. */
  allowedRoles?: string[];
}

// Maps each role to its home workspace path
const ROLE_HOME: Record<string, string> = {
  doctor: '/doctor',
  patient: '/patient',
  researcher: '/dashboard',
  admin: '/admin',
};

export default function ProtectedRoute({ allowedRoles }: Props) {
  const { user, hydrated, refreshUser, logout } = useAuth();
  const location = useLocation();

  // Wait for auth store to hydrate from localStorage AND backend verification
  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-xs">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  // Not logged in → redirect to login, preserve intended path
  const token = localStorage.getItem('nm_token');
  if (!user || !token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Status check: Pending Approval
  const status = (user.status || 'active').toLowerCase();
  if (status === 'pending') {
    const requestedRole = (user.role || 'user').toUpperCase();
    return (
      <div className="min-h-screen bg-[#0B0F19] neural-bg flex items-center justify-center p-6 relative">
        <div className="max-w-md w-full bg-slate-900/90 border border-amber-500/30 rounded-3xl p-8 text-center space-y-6 shadow-2xl backdrop-blur-xl">
          <div className="w-20 h-20 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400 animate-pulse">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </div>

          <div>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-500/10 border border-amber-500/30 text-amber-300">
              Account Pending Review
            </span>
            <h1 className="text-2xl font-black text-white mt-4">Verification In Progress</h1>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              Your request for <span className="text-cyan-400 font-semibold">{requestedRole}</span> clinical / research privileges has been submitted and is currently under review by a NeuroMind administrator.
            </p>
          </div>

          <div className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800 text-left text-xs space-y-2">
            <div className="flex justify-between text-slate-400">
              <span>Applicant:</span>
              <span className="text-white font-medium">{user.full_name || user.email}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Requested Role:</span>
              <span className="text-amber-400 font-semibold capitalize">{user.role}</span>
            </div>
            {user.institution && (
              <div className="flex justify-between text-slate-400">
                <span>Institution:</span>
                <span className="text-slate-200">{user.institution}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>Status:</span>
              <span className="text-amber-400 font-semibold uppercase text-[10px] bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">Pending Approval</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => refreshUser()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition shadow-lg shadow-cyan-900/30"
            >
              Refresh Approval Status
            </button>
            <button
              onClick={() => logout()}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition border border-slate-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Status check: Suspended or Rejected
  if (status === 'suspended' || status === 'rejected') {
    return (
      <div className="min-h-screen bg-[#0B0F19] neural-bg flex items-center justify-center p-6 relative">
        <div className="max-w-md w-full bg-slate-900/90 border border-rose-500/30 rounded-3xl p-8 text-center space-y-6 shadow-2xl backdrop-blur-xl">
          <div className="w-20 h-20 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>

          <div>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-rose-500/10 border border-rose-500/30 text-rose-300">
              Access {status === 'suspended' ? 'Suspended' : 'Denied'}
            </span>
            <h1 className="text-2xl font-black text-white mt-4">Account Inactive</h1>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              {status === 'suspended'
                ? 'Your account has been temporarily suspended by a platform administrator. Please contact IT support.'
                : `Your access request was declined. Reason: ${user.rejection_reason || 'Verification requirements not satisfied.'}`}
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={() => logout()}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition border border-slate-700"
            >
              Sign Out & Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Normalize user role for comparison (handles enum values like "RESEARCHER")
  const role = (user.role || '').toLowerCase();

  // Role check — never trust frontend-only role values
  if (allowedRoles && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());
    if (!normalizedAllowed.includes(role)) {
      const correctPath = ROLE_HOME[role] || '/login';
      return (
        <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center p-6">
          <div className="max-w-sm text-center space-y-5">
            {/* Icon */}
            <div className="w-20 h-20 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto">
              <svg className="w-9 h-9 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            </div>

            <div>
              <h1 className="text-xl font-bold text-white mb-2">Access Restricted</h1>
              <p className="text-slate-400 text-sm leading-relaxed">
                This workspace is not available for your role.
                <br />
                <span className="text-rose-400 font-semibold capitalize">({role})</span> accounts cannot access this section.
              </p>
            </div>

            <a
              href={correctPath}
              className="inline-flex items-center gap-2 mt-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-cyan-900/30"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
              </svg>
              Go to My Workspace
            </a>
          </div>
        </div>
      );
    }
  }

  return <Outlet />;
}
