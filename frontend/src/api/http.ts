import axios, { type AxiosRequestConfig } from 'axios';
import { showToast } from 'vant';
import { isFirebaseMode } from '@/lib/mode';
import { getFriendlyDeviceName, getPersistentDeviceId } from '@/lib/device';
import {
  buildOfflineKey,
  isCacheableReadUrl,
  offlineState,
  readOfflineOrderFilterFallback,
  readOfflineResponse,
  saveOfflineResponse,
} from '@/utils/offlineCache';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

let isRefreshing = false;
let pendingQueue: Array<(token: string | null) => void> = [];

const PUBLIC_AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

function isPublicAuthCall(url?: string) {
  if (!url) return false;
  return PUBLIC_AUTH_ENDPOINTS.some((ep) => url.includes(ep));
}

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('ms_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['X-Device-Id'] = getPersistentDeviceId();
  config.headers['X-Device-Name'] = encodeURIComponent(getFriendlyDeviceName());
  return config;
});

axiosClient.interceptors.response.use(
  (res) => {
    offlineState.isOffline = false;
    offlineState.usingCachedData = false;
    const method = (res.config?.method || 'get').toLowerCase();
    if (method === 'get' && isCacheableReadUrl(res.config?.url) && res.config?.responseType !== 'blob') {
      const key = buildOfflineKey(res.config.url || '', res.config.params);
      void saveOfflineResponse(key, res.data);
    }
    return res;
  },
  async (error) => {
    const original = error.config;
    // Offline Read-Only Mode: seamlessly serve locally cached snapshots when network is unreachable
    if (!error.response && original) {
      const method = (original.method || 'get').toLowerCase();
      if (method === 'get' && isCacheableReadUrl(original.url)) {
        const key = buildOfflineKey(original.url || '', original.params);
        let cached = await readOfflineResponse(key);
        if (!cached && (original.url || '').split('?')[0] === '/orders') {
          cached = await readOfflineOrderFilterFallback(original.params);
        }
        if (cached) {
          offlineState.isOffline = true;
          offlineState.usingCachedData = true;
          return {
            data: cached.data,
            status: 200,
            statusText: 'OK (Offline Cache)',
            headers: { 'x-qingji-offline': '1' },
            config: original,
          };
        }
      } else if (method !== 'get' && typeof navigator !== 'undefined' && !navigator.onLine) {
        offlineState.isOffline = true;
        showToast('当前处于离线查看模式，恢复网络后可保存修改');
      }
    }
    if (error.response?.status === 503 && error.response?.data?.code === 'MAINTENANCE_MODE') {
      window.dispatchEvent(
        new CustomEvent('qingji:maintenance', {
          detail: { message: error.response?.data?.message || '系统正在例行升级维护中，请稍后再试' },
        })
      );
      return Promise.reject(error);
    }
    if (error.response?.status === 401 && original && !original._retry && !isPublicAuthCall(original.url)) {
      const refreshToken = localStorage.getItem('ms_refresh_token');
      if (!refreshToken) {
        notifySessionRevoked();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        original._retry = true;
        return new Promise((resolve, reject) => {
          pendingQueue.push((newToken) => {
            if (newToken) {
              original.headers.Authorization = `Bearer ${newToken}`;
              resolve(axiosClient(original));
            } else {
              reject(error);
            }
          });
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken },
          {
            timeout: 12000,
            headers: {
              'X-Device-Id': getPersistentDeviceId(),
              'X-Device-Name': encodeURIComponent(getFriendlyDeviceName()),
            },
          }
        );
        localStorage.setItem('ms_access_token', data.accessToken);
        localStorage.setItem('ms_refresh_token', data.refreshToken);
        window.dispatchEvent(
          new CustomEvent('qingji:tokens-refreshed', {
            detail: { accessToken: data.accessToken, refreshToken: data.refreshToken, sessionId: data.sessionId },
          })
        );
        pendingQueue.forEach((cb) => cb(data.accessToken));
        pendingQueue = [];
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return axiosClient(original);
      } catch (refreshErr) {
        pendingQueue.forEach((cb) => cb(null));
        pendingQueue = [];
        notifySessionRevoked();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export function notifySessionRevoked() {
  const hadToken = Boolean(localStorage.getItem('ms_access_token'));
  localStorage.removeItem('ms_access_token');
  localStorage.removeItem('ms_refresh_token');
  const currentPath =
    import.meta.env.VITE_HASH_ROUTER === 'true'
      ? (window.location.hash.replace(/^#/, '') || '/')
      : window.location.pathname;
  if (hadToken) {
    window.dispatchEvent(new CustomEvent('qingji:session-revoked'));
  } else if (
    !currentPath.startsWith('/login') &&
    !currentPath.startsWith('/s/') &&
    !currentPath.startsWith('/b/') &&
    !currentPath.startsWith('/admin')
  ) {
    window.location.href = import.meta.env.VITE_HASH_ROUTER === 'true' ? '/#/login' : '/login';
  }
}

async function runFirebaseCall(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: any,
  config?: AxiosRequestConfig
) {
  try {
    const { firebaseRequest } = await import('@/api/firebaseBackend');
    return await firebaseRequest(method, url, data, {
      params: config?.params,
      responseType: config?.responseType,
    });
  } catch (err: any) {
    if (err?.response?.status === 401 && !isPublicAuthCall(url)) {
      notifySessionRevoked();
    }
    throw err;
  }
}

const http = {
  get(url: string, config?: AxiosRequestConfig) {
    if (isFirebaseMode) return runFirebaseCall('GET', url, undefined, config);
    return axiosClient.get(url, config);
  },
  post(url: string, data?: any, config?: AxiosRequestConfig) {
    if (isFirebaseMode) return runFirebaseCall('POST', url, data, config);
    return axiosClient.post(url, data, config);
  },
  put(url: string, data?: any, config?: AxiosRequestConfig) {
    if (isFirebaseMode) return runFirebaseCall('PUT', url, data, config);
    return axiosClient.put(url, data, config);
  },
  patch(url: string, data?: any, config?: AxiosRequestConfig) {
    if (isFirebaseMode) return runFirebaseCall('PUT', url, data, config);
    return axiosClient.patch(url, data, config);
  },
  delete(url: string, config?: AxiosRequestConfig) {
    if (isFirebaseMode) return runFirebaseCall('DELETE', url, undefined, config);
    return axiosClient.delete(url, config);
  },
};

export default http;
