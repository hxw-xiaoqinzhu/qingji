<template>
  <div class="min-h-screen w-full bg-[#FAFAFA] flex flex-col items-center justify-center p-4 relative overflow-hidden">
    <!-- Midnight Christmas Full-Bleed Scenic Login Backdrop -->
    <template v-if="adminTheme.isChristmas">
      <img
        :src="adminAsset('themes/christmas/night-village-banner.jpg')"
        alt=""
        class="pointer-events-none fixed inset-0 w-full h-full object-cover object-center opacity-70 z-0"
      />
      <div
        class="pointer-events-none fixed inset-0 z-0"
        style="background: radial-gradient(circle at 50% 42%, rgba(19, 23, 34, 0.56) 0%, rgba(17, 21, 31, 0.88) 72%, #131722 100%);"
      />
      <img
        :src="adminAsset('themes/christmas/night-lantern.png')"
        alt=""
        class="pointer-events-none fixed top-0 left-8 w-[84px] opacity-85 z-[1] hidden md:block drop-shadow-[0_8px_20px_rgba(240,190,108,0.45)]"
      />
      <AdminSnowCanvas />
    </template>

    <!-- Floating Top-Right 3-Theme Switcher on Login -->
    <div class="fixed top-4 right-4 z-20 inline-flex items-center p-0.5 rounded-lg border border-zinc-200 bg-white/90 backdrop-blur-md shadow-sm">
      <button
        type="button"
        class="inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium transition-all"
        :class="adminTheme.theme === 'light' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900'"
        @click="adminTheme.setTheme('light')"
      >
        <Sun class="w-3.5 h-3.5" />
        <span>浅色</span>
      </button>
      <button
        type="button"
        class="inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium transition-all"
        :class="adminTheme.theme === 'dark' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900'"
        @click="adminTheme.setTheme('dark')"
      >
        <Moon class="w-3.5 h-3.5" />
        <span>深色</span>
      </button>
      <button
        type="button"
        class="inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium transition-all"
        :class="adminTheme.theme === 'christmas' ? 'bg-[#C43A52] text-white' : 'text-zinc-500 hover:text-zinc-900'"
        @click="adminTheme.setTheme('christmas')"
      >
        <Sparkles class="w-3.5 h-3.5" />
        <span>圣诞</span>
      </button>
    </div>

    <div class="w-full max-w-[400px] relative z-10">
      <!-- Brand Header -->
      <div class="flex flex-col items-center text-center mb-6">
        <div class="relative w-12 h-12 rounded-xl bg-zinc-900 text-white flex items-center justify-center shadow-md mb-3">
          <ShieldCheck class="w-5 h-5" />
          <img
            v-if="adminTheme.isChristmas"
            :src="adminAsset('themes/christmas/santa-hat.png')"
            alt=""
            class="pointer-events-none absolute -top-5 -right-3.5 w-9 h-9 object-contain rotate-12 drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
          />
        </div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">
          {{ isForceChangeMode ? '首次登录 · 修改默认密码' : adminTheme.isChristmas ? '🎄 晴记 · 圣诞星夜控制台' : '晴记 · 超管控制台' }}
        </h1>
        <p class="text-sm text-zinc-500 mt-1">
          {{
            isForceChangeMode
              ? '为保障全局数据安全，请先将默认密码修改为强密码'
              : adminTheme.isChristmas
                ? 'Merry Christmas · 全局数据监控与多设备会话管理'
                : '全局数据监控、账号管控与多设备会话管理'
          }}
        </p>
      </div>

      <!-- Mode 1: Admin Login Form -->
      <div v-if="!isForceChangeMode" class="shadcn-card p-6">
        <form class="space-y-4" @submit.prevent="handleLogin">
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">管理员账号</label>
            <input
              v-model="form.username"
              type="text"
              autocomplete="username"
              placeholder="请输入管理员账号"
              class="shadcn-input w-full"
              required
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">密码</label>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="请输入管理员密码"
                class="shadcn-input w-full pr-9"
                required
              />
              <button
                type="button"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            v-if="errorMsg"
            class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ errorMsg }}</span>
          </div>

          <button type="submit" :disabled="submitting" class="shadcn-btn-primary w-full h-10">
            <Loader2 v-if="submitting" class="w-4 h-4 animate-spin" />
            <span>{{ submitting ? '正在验证...' : '登录超管后台' }}</span>
          </button>
        </form>
      </div>

      <!-- Mode 2: Mandatory First-Login Password Change -->
      <div v-else class="shadcn-card p-6">
        <div class="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 mb-4 flex items-start gap-2">
          <KeyRound class="w-4 h-4 shrink-0 mt-0.5" />
          <span>检测到您正在使用初始默认密码。完成改密后将自动进入超管工作台。</span>
        </div>

        <form class="space-y-4" @submit.prevent="handleForceChange">
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">当前密码</label>
            <input
              v-model="pwdForm.oldPassword"
              type="password"
              autocomplete="current-password"
              placeholder="输入当前默认密码"
              class="shadcn-input w-full"
              required
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">新密码</label>
            <input
              v-model="pwdForm.newPassword"
              type="password"
              autocomplete="new-password"
              placeholder="至少 8 位，需同时包含字母和数字"
              class="shadcn-input w-full"
              required
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">确认新密码</label>
            <input
              v-model="pwdForm.confirmPassword"
              type="password"
              autocomplete="new-password"
              placeholder="再次输入新密码"
              class="shadcn-input w-full"
              required
            />
          </div>

          <!-- Password rule checklist -->
          <div class="grid grid-cols-2 gap-1.5 text-[11.5px] pt-1">
            <div :class="pwdForm.newPassword.length >= 8 ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
              <CheckCircle2 class="w-3.5 h-3.5" /> 长度 ≥ 8 位
            </div>
            <div :class="/[a-zA-Z]/.test(pwdForm.newPassword) && /[0-9]/.test(pwdForm.newPassword) ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
              <CheckCircle2 class="w-3.5 h-3.5" /> 包含字母与数字
            </div>
            <div :class="pwdForm.newPassword && pwdForm.newPassword.toLowerCase() !== 'admin' ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
              <CheckCircle2 class="w-3.5 h-3.5" /> 非默认弱口令
            </div>
            <div :class="pwdForm.newPassword && pwdForm.newPassword === pwdForm.confirmPassword ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
              <CheckCircle2 class="w-3.5 h-3.5" /> 两次输入一致
            </div>
          </div>

          <div
            v-if="errorMsg"
            class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ errorMsg }}</span>
          </div>

          <div class="flex gap-2 pt-1">
            <button type="button" class="shadcn-btn-outline flex-1 h-10" @click="cancelForceChange">
              返回登录
            </button>
            <button type="submit" :disabled="submitting" class="shadcn-btn-primary flex-[2] h-10">
              <Loader2 v-if="submitting" class="w-4 h-4 animate-spin" />
              <span>{{ submitting ? '正在保存...' : '确认修改并进入' }}</span>
            </button>
          </div>
        </form>
      </div>

      <div class="mt-5 text-center">
        <a href="/calendar" target="_blank" rel="noopener noreferrer" class="text-xs text-zinc-400 hover:text-zinc-700 transition-colors">
          ← 在新标签页打开晴记用户端
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-vue-next';
import { useAdminAuthStore } from '@/stores/adminAuth';
import { useAdminThemeStore } from '@/stores/adminTheme';
import { adminAsset } from '@/utils/safeUrl';
import AdminSnowCanvas from '@/components/AdminSnowCanvas.vue';

const route = useRoute();
const router = useRouter();
const adminAuth = useAdminAuthStore();
const adminTheme = useAdminThemeStore();

const isForceChangeMode = ref(false);
const showPassword = ref(false);
const submitting = ref(false);
const errorMsg = ref('');

const form = reactive({
  username: 'admin',
  password: '',
});

const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
});

function resolveSafeRedirect(raw: unknown): string {
  if (typeof raw !== 'string') return '/dashboard';
  const trimmed = raw.trim();
  if (!/^\/(?!\/|login(?:\b|\/|\?|#))/.test(trimmed)) return '/dashboard';
  return trimmed;
}

onMounted(async () => {
  void adminTheme.loadPublicAppearance();
  if (adminAuth.token) {
    const me = await adminAuth.fetchMe();
    if (me) {
      if (me.mustChangePassword) {
        isForceChangeMode.value = true;
      } else {
        router.replace(resolveSafeRedirect(route.query.redirect));
      }
    }
  }
});

async function handleLogin() {
  errorMsg.value = '';
  submitting.value = true;
  try {
    const res = await adminAuth.login(form.username.trim(), form.password);
    void adminTheme.syncPendingTheme();
    if (res.admin?.mustChangePassword) {
      pwdForm.oldPassword = form.password;
      isForceChangeMode.value = true;
      return;
    }
    router.replace(resolveSafeRedirect(route.query.redirect));
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.error || '登录失败，请检查账号密码';
  } finally {
    submitting.value = false;
  }
}

async function handleForceChange() {
  errorMsg.value = '';
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    errorMsg.value = '两次输入的新密码不一致';
    return;
  }
  submitting.value = true;
  try {
    await adminAuth.changePassword(pwdForm.oldPassword, pwdForm.newPassword);
    void adminTheme.syncPendingTheme();
    router.replace(resolveSafeRedirect(route.query.redirect));
  } catch (err: any) {
    if (err?.response?.status === 401) {
      adminAuth.clearSession();
      isForceChangeMode.value = false;
      errorMsg.value = '会话已过期，请重新登录';
    } else {
      errorMsg.value = err?.response?.data?.error || '修改密码失败，请重试';
    }
  } finally {
    submitting.value = false;
  }
}

function cancelForceChange() {
  adminAuth.clearSession();
  isForceChangeMode.value = false;
  errorMsg.value = '';
  form.password = '';
  pwdForm.oldPassword = '';
  pwdForm.newPassword = '';
  pwdForm.confirmPassword = '';
}
</script>
