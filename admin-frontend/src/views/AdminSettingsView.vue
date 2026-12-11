<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl font-semibold tracking-tight text-zinc-950">系统配置与审计</h1>
      <p class="text-sm text-zinc-500 mt-0.5">动态调整注册策略与上传配额（无需重启服务），管理超管密码并查阅审计日志</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <!-- Dynamic System Config -->
      <div class="shadcn-card p-6">
        <h2 class="text-sm font-semibold text-zinc-950">平台动态配置</h2>
        <p class="text-xs text-zinc-500 mt-0.5">保存后 5 秒内在全站生效</p>

        <div v-if="loadingConfig" class="space-y-4 mt-5">
          <div class="flex items-center justify-between py-2 border-b border-zinc-100">
            <div class="space-y-1.5">
              <div class="shadcn-skeleton h-4 w-24" />
              <div class="shadcn-skeleton h-3 w-48" />
            </div>
            <div class="shadcn-skeleton h-6 w-11 rounded-full" />
          </div>
          <div class="space-y-1.5">
            <div class="shadcn-skeleton h-3 w-36" />
            <div class="shadcn-skeleton h-9 w-full rounded-lg" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <div class="shadcn-skeleton h-3 w-28" />
              <div class="shadcn-skeleton h-9 w-full rounded-lg" />
            </div>
            <div class="space-y-1.5">
              <div class="shadcn-skeleton h-3 w-28" />
              <div class="shadcn-skeleton h-9 w-full rounded-lg" />
            </div>
          </div>
        </div>

        <form v-else class="space-y-4 mt-5 admin-fade-in" @submit.prevent="saveConfig">
          <div class="flex items-center justify-between py-2 border-b border-zinc-100">
            <div>
              <div class="text-sm font-medium text-zinc-900">开放公开注册</div>
              <div class="text-xs text-zinc-500">关闭后仅超管可在后台手动开通新账号</div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="config.allowPublicRegister"
              class="w-11 h-6 rounded-full transition-colors relative shrink-0"
              :class="config.allowPublicRegister ? 'bg-zinc-900' : 'bg-zinc-200'"
              @click="config.allowPublicRegister = !config.allowPublicRegister"
            >
              <span
                class="block w-5 h-5 rounded-full bg-white shadow-xs transition-transform absolute top-0.5"
                :class="config.allowPublicRegister ? 'translate-x-5' : 'translate-x-0.5'"
              />
            </button>
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">注册邀请码（留空表示不限制）</label>
            <input
              v-model="config.registerInviteCode"
              type="text"
              class="shadcn-input w-full"
              placeholder="仅公开注册开启时生效，留空则无需邀请码"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-zinc-700">单账号图片空间上限 (MB)</label>
              <input v-model.number="config.maxUploadMbPerUser" type="number" min="5" max="500" class="shadcn-input w-full" />
            </div>
            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-zinc-700">单账号图片数量上限 (张)</label>
              <input v-model.number="config.maxUploadFilesPerUser" type="number" min="10" max="2000" class="shadcn-input w-full" />
            </div>
          </div>

          <div class="flex items-center justify-between pt-2">
            <span v-if="configSavedMsg" class="text-xs text-emerald-700 font-medium">{{ configSavedMsg }}</span>
            <span v-else />
            <button type="submit" :disabled="savingConfig" class="shadcn-btn-primary">
              {{ savingConfig ? '保存中...' : '保存系统配置' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Admin Password Change -->
      <div class="shadcn-card p-6">
        <h2 class="text-sm font-semibold text-zinc-950">修改超管密码</h2>
        <p class="text-xs text-zinc-500 mt-0.5">定期更换超管密码以保证后台安全（至少 8 位且包含字母与数字）</p>

        <form class="space-y-3.5 mt-5" @submit.prevent="submitAdminPwd">
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">当前密码</label>
            <input v-model="pwdForm.oldPassword" type="password" required class="shadcn-input w-full" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">新密码</label>
            <input v-model="pwdForm.newPassword" type="password" required minlength="8" class="shadcn-input w-full" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">确认新密码</label>
            <input v-model="pwdForm.confirmPassword" type="password" required minlength="8" class="shadcn-input w-full" />
          </div>

          <div v-if="pwdMsg" class="text-xs" :class="pwdIsErr ? 'text-red-600' : 'text-emerald-700'">
            {{ pwdMsg }}
          </div>

          <div class="flex justify-end pt-1">
            <button type="submit" :disabled="savingPwd" class="shadcn-btn-primary">
              {{ savingPwd ? '提交中...' : '更新超管密码' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Audit Logs -->
    <div class="shadcn-card overflow-hidden">
      <div class="p-5 border-b border-zinc-200 flex items-center justify-between">
        <div>
          <h2 class="text-sm font-semibold text-zinc-950">超管审计日志</h2>
          <p class="text-xs text-zinc-500 mt-0.5">最近 100 条高权限操作留痕</p>
        </div>
        <button class="shadcn-btn-outline h-8 px-2.5 text-xs" @click="loadLogs">
          <RefreshCw class="w-4 h-4 shrink-0" />
          <span>刷新日志</span>
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">时间</th>
              <th class="py-3 px-4">动作</th>
              <th class="py-3 px-4">摘要</th>
              <th class="py-3 px-4">来源 IP</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100">
            <template v-if="loadingLogs && logs.length === 0">
              <tr v-for="i in 6" :key="i">
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-32" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-5 w-24" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-64" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-24" /></td>
              </tr>
            </template>
            <tr v-for="log in logs" v-else :key="log.id" class="hover:bg-zinc-50/70 admin-fade-in">
              <td class="py-2.5 px-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap">{{ fmtTime(log.createdAt) }}</td>
              <td class="py-2.5 px-4">
                <span class="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-mono text-[11px]">{{ log.action }}</span>
              </td>
              <td class="py-2.5 px-4 text-zinc-800">{{ log.summary }}</td>
              <td class="py-2.5 px-4 font-mono text-xs text-zinc-500">{{ log.ip }}</td>
            </tr>
            <tr v-if="logs.length === 0">
              <td colspan="4" class="py-10 text-center text-zinc-400">暂无审计日志</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import { RefreshCw } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import { useAdminAuthStore } from '@/stores/adminAuth';

const adminAuth = useAdminAuthStore();

const config = reactive({
  allowPublicRegister: false,
  registerInviteCode: '',
  maxUploadMbPerUser: 50,
  maxUploadFilesPerUser: 100,
});
const loadingConfig = ref(true);
const savingConfig = ref(false);
const configSavedMsg = ref('');

const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });
const savingPwd = ref(false);
const pwdMsg = ref('');
const pwdIsErr = ref(false);

const logs = ref<any[]>([]);
const loadingLogs = ref(true);

function fmtTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm:ss');
}

async function loadConfig() {
  loadingConfig.value = true;
  try {
    const { data } = await adminHttp.get('/config');
    if (data.config) Object.assign(config, data.config);
  } finally {
    loadingConfig.value = false;
  }
}

async function saveConfig() {
  savingConfig.value = true;
  configSavedMsg.value = '';
  try {
    const { data } = await adminHttp.put('/config', config);
    if (data.config) Object.assign(config, data.config);
    configSavedMsg.value = '已保存并生效';
    loadLogs();
  } finally {
    savingConfig.value = false;
  }
}

async function submitAdminPwd() {
  pwdMsg.value = '';
  pwdIsErr.value = false;
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    pwdIsErr.value = true;
    pwdMsg.value = '两次输入的新密码不一致';
    return;
  }
  savingPwd.value = true;
  try {
    await adminAuth.changePassword(pwdForm.oldPassword, pwdForm.newPassword);
    pwdMsg.value = '超管密码已更新';
    pwdForm.oldPassword = '';
    pwdForm.newPassword = '';
    pwdForm.confirmPassword = '';
    loadLogs();
  } catch (err: any) {
    pwdIsErr.value = true;
    pwdMsg.value = err?.response?.data?.error || '修改密码失败';
  } finally {
    savingPwd.value = false;
  }
}

async function loadLogs() {
  loadingLogs.value = true;
  try {
    const { data } = await adminHttp.get('/audit-logs', { params: { limit: 100 } });
    logs.value = data.logs || [];
  } finally {
    loadingLogs.value = false;
  }
}

onMounted(() => {
  loadConfig();
  loadLogs();
});
</script>
