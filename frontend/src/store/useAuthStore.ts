import { create } from "zustand";
import {
  User,
  getUser,
  getMe,
  login as authLogin,
  signup as authSignup,
  googleLogin as authGoogleLogin,
  logout as authLogout,
  demoLogin as authDemoLogin,
} from "../services/auth";

interface AuthState {
  user: User | null;
  hydrated: boolean;
  init: () => Promise<void>;
  login: (email: string, pass: string) => Promise<User>;
  signup: (
    email: string,
    pass: string,
    name?: string,
    role?: string,
    qualification?: string,
    institution?: string,
    experience_years?: number
  ) => Promise<User>;
  googleLogin: (payload: { credential?: string; email?: string; name?: string; role?: string }) => Promise<User>;
  loginDemo: (demo: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  hydrated: false,

  init: async () => {
    // 1. Initial optimistic hydration from localStorage if available
    const cached = getUser();
    const token = localStorage.getItem("nm_token");

    if (!token) {
      set({ user: null, hydrated: true });
      return;
    }

    if (cached) {
      set({ user: cached, hydrated: true });
    }

    // 2. Authoritative backend verification against /api/auth/me
    try {
      const verified = await getMe();
      set({ user: verified, hydrated: true });
    } catch (err: any) {
      // If token expired or rejected by backend, clear session
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        localStorage.removeItem("nm_token");
        localStorage.removeItem("nm_user");
        set({ user: null, hydrated: true });
      } else {
        // Network error or server starting up: retain cached if available
        set({ hydrated: true });
      }
    }
  },

  refreshUser: async () => {
    try {
      const verified = await getMe();
      set({ user: verified });
      return verified;
    } catch {
      return null;
    }
  },

  login: async (email, pass) => {
    const res = await authLogin(email, pass);
    // Ensure we fetch the authoritative role directly from backend context
    const verified = await getMe().catch(() => res.user);
    set({ user: verified });
    return verified;
  },

  loginDemo: async (demo) => {
    const res = await authDemoLogin(demo);
    const verified = await getMe().catch(() => res.user);
    set({ user: verified });
    return verified;
  },

  signup: async (email, pass, name, role = "patient", qualification, institution, experience_years) => {
    const res = await authSignup(email, pass, name, role, qualification, institution, experience_years);
    const verified = await getMe().catch(() => res.user);
    set({ user: verified });
    return verified;
  },

  googleLogin: async (payload) => {
    const res = await authGoogleLogin(payload);
    const verified = await getMe().catch(() => res.user);
    set({ user: verified });
    return verified;
  },

  logout: () => {
    authLogout();
    set({ user: null });
  },
}));
