import { defineStore } from 'pinia';
import adminHttp, { ADMIN_TOKEN_KEY } from '@/api/adminHttp';

export interface AdminProfile {
  id: string;
  username: string;
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  lastLoginIp?: string | null;
}

export const useAdminAuthStore = defineStore('adminAuth', {
  state: () => ({
    token: localStorage.getItem(ADMIN_TOKEN_KEY) as string | null,
    admin: null as AdminProfile | null,
    loading: false,
  }),
  getters: {
    isAuthenticated: (s) => Boolean(s.token),
    mustChangePassword: (s) => Boolean(s.admin?.mustChangePassword),
  },
  actions: {
    setSession(token: string, admin: AdminProfile) {
      this.token = token;
      this.admin = admin;
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    },
    clearSession() {
      this.token = null;
      this.admin = null;
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    },
    async login(username: string, password: string) {
      this.loading = true;
      try {
        const { data } = await adminHttp.post('/login', { username, password });
        this.setSession(data.token, data.admin);
        return data;
      } finally {
        this.loading = false;
      }
    },
    async fetchMe() {
      if (!this.token) return null;
      try {
        const { data } = await adminHttp.get('/me');
        this.admin = data.admin;
        return data.admin as AdminProfile;
      } catch (err: any) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          this.clearSession();
          return null;
        }
        // Transient network / 502 error: preserve existing token & profile instead of kicking admin out
        return this.admin;
      }
    },
    async changePassword(oldPassword: string, newPassword: string) {
      const { data } = await adminHttp.post('/change-password', { oldPassword, newPassword });
      this.setSession(data.token, data.admin);
      return data;
    },
    async logout() {
      try {
        await adminHttp.post('/logout');
      } catch {
        // ignore network errors on logout
      }
      this.clearSession();
    },
  },
});
