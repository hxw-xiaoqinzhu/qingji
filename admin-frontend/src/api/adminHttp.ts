import axios from 'axios';

export const ADMIN_TOKEN_KEY = 'qj_admin_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

const adminHttp = axios.create({
  baseURL: `${API_BASE_URL}/admin`,
  timeout: 20000,
});

adminHttp.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminHttp.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    const url = String(error.config?.url || '');

    if (status === 401 && !url.includes('/login')) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      if (!window.location.pathname.startsWith('/admin/login')) {
        window.location.href = '/admin/login';
      }
    } else if (status === 403 && code === 'MUST_CHANGE_PASSWORD') {
      if (!window.location.pathname.startsWith('/admin/login')) {
        window.location.href = '/admin/login?forceChange=1';
      }
    }
    return Promise.reject(error);
  }
);

export default adminHttp;
