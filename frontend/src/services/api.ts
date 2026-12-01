import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: API_URL,
  timeout: 300000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("nm_token");
  if (token) {
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const reqUrl = error.config?.url || "";
      // Do not redirect on auth endpoints (login/signup) so the user sees the error message
      if (
        !reqUrl.includes("/api/auth/login") &&
        !reqUrl.includes("/api/auth/signup") &&
        !reqUrl.includes("/api/auth/google-login")
      ) {
        localStorage.removeItem("nm_token");
        localStorage.removeItem("nm_user");
        const publicRoutes = ["/", "/login", "/signup", "/register", "/about", "/features", "/contact"];
        if (!publicRoutes.includes(window.location.pathname)) {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
