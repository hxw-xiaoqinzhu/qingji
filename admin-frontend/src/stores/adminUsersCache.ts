import { defineStore } from 'pinia';
import { ref } from 'vue';
import adminHttp from '@/api/adminHttp';

export interface AdminUserSummary {
  id: string;
  username: string;
  studioName: string;
  phone?: string | null;
  disabled: boolean;
}

const TTL_MS = 45_000;

export const useAdminUsersCacheStore = defineStore('adminUsersCache', () => {
  const users = ref<AdminUserSummary[]>([]);
  const loading = ref(false);
  let loadedAt = 0;
  let inflight: Promise<AdminUserSummary[]> | null = null;

  async function ensureLoaded(force = false): Promise<AdminUserSummary[]> {
    if (!force && users.value.length > 0 && Date.now() - loadedAt < TTL_MS) {
      return users.value;
    }
    if (inflight && !force) return inflight;

    loading.value = true;
    const req = adminHttp
      .get('/users')
      .then(({ data }) => {
        const list: AdminUserSummary[] = (data?.users || []).map((u: any) => ({
          id: u.id,
          username: u.username,
          studioName: u.studioName || u.username,
          phone: u.phone || null,
          disabled: Boolean(u.disabled),
        }));
        users.value = list;
        loadedAt = Date.now();
        return list;
      })
      .finally(() => {
        loading.value = false;
        if (inflight === req) inflight = null;
      });

    inflight = req;
    return req;
  }

  function invalidate() {
    loadedAt = 0;
  }

  return { users, loading, ensureLoaded, invalidate };
});
