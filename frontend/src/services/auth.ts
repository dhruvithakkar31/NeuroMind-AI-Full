import api from "./api";

export interface User {
  id: number;
  email: string;
  full_name?: string;
  role: "doctor" | "patient" | "researcher" | "admin" | "viewer" | string;
  status?: "active" | "pending" | "rejected" | "suspended" | string;
  qualification?: string;
  institution?: string;
  experience_years?: number;
  rejection_reason?: string;
  approved_at?: string;
  is_active: boolean;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export async function signup(
  email: string,
  password: string,
  full_name?: string,
  role: string = "patient",
  qualification?: string,
  institution?: string,
  experience_years?: number
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/signup", {
    email,
    password,
    full_name,
    role,
    qualification,
    institution,
    experience_years,
  });
  localStorage.setItem("nm_token", data.access_token);
  localStorage.setItem("nm_user", JSON.stringify(data.user));
  return data;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/login", { email, password });
  localStorage.setItem("nm_token", data.access_token);
  localStorage.setItem("nm_user", JSON.stringify(data.user));
  return data;
}

export async function googleLogin(payload: {
  credential?: string;
  email?: string;
  name?: string;
  role?: string;
}): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/google-login", payload);
  localStorage.setItem("nm_token", data.access_token);
  localStorage.setItem("nm_user", JSON.stringify(data.user));
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>("/api/auth/me");
  localStorage.setItem("nm_user", JSON.stringify(data));
  return data;
}

export function logout() {
  localStorage.removeItem("nm_token");
  localStorage.removeItem("nm_user");
  window.location.href = "/login";
}

export async function demoLogin(demo: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/demo-login", { demo });
  localStorage.setItem("nm_token", data.access_token);
  localStorage.setItem("nm_user", JSON.stringify(data.user));
  return data;
}

export function getUser(): User | null {
  const r = localStorage.getItem("nm_user");
  try {
    return r ? JSON.parse(r) : null;
  } catch {
    return null;
  }
}

// Admin Workflows
export async function listAllUsers(): Promise<User[]> {
  const { data } = await api.get<User[]>("/api/auth/users");
  return data;
}

export async function updateUserRoleAdmin(userId: number, role: string): Promise<User> {
  const { data } = await api.put<User>(`/api/auth/users/${userId}/role`, { role });
  return data;
}
