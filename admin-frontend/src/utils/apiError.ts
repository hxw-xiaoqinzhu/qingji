export function extractAdminApiError(err: unknown, fallback = '操作失败，请稍后重试'): string {
  const e = err as {
    response?: { data?: { error?: string; message?: string }; status?: number };
    message?: string;
    code?: string;
  };
  const serverMsg = e?.response?.data?.error || e?.response?.data?.message;
  if (typeof serverMsg === 'string' && serverMsg.trim()) return serverMsg.trim();
  if (e?.code === 'ECONNABORTED') return '请求超时，请检查网络后重试';
  if (!e?.response && e?.message === 'Network Error') return '网络连接异常，请稍后重试';
  if (e?.response?.status === 429) return '操作过于频繁，请稍后再试';
  return fallback;
}
