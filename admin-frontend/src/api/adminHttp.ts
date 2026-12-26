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

let redirectingToLogin = false;

adminHttp.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    const url = String(error.config?.url || '');

    if (status === 401 && !url.includes('/login')) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      if (!redirectingToLogin && !window.location.pathname.startsWith('/admin/login')) {
        redirectingToLogin = true;
        const currentPath = window.location.pathname.replace(/^\/admin/, '') + window.location.search;
        const redirect = currentPath && currentPath.startsWith('/') && !currentPath.startsWith('/login')
          ? `?redirect=${encodeURIComponent(currentPath)}`
          : '';
        window.location.replace(`/admin/login${redirect}`);
      }
    } else if (status === 403 && code === 'MUST_CHANGE_PASSWORD') {
      if (!redirectingToLogin && !window.location.pathname.startsWith('/admin/login')) {
        redirectingToLogin = true;
        window.location.replace('/admin/login?forceChange=1');
      }
    }
    return Promise.reject(error);
  }
);

export default adminHttp;
