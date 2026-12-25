<template>
  <div
    class="login-page relative h-full scroll-pane no-scrollbar overflow-x-hidden flex flex-col"
    :class="[`login-theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface }]"
  >
    <!-- Full-Screen Canvas (Adapts seamlessly across all 10 themes!) -->
    <div
      class="login-full-bg"
      :class="[`login-theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface }]"
      aria-hidden="true"
    >
      <template v-if="ui.isChristmas">
        <img
          src="/themes/christmas/night-village-banner.jpg"
          alt=""
          class="absolute inset-0 w-full h-full object-cover object-center opacity-85"
        />
        <div
          class="absolute inset-0"
          style="background: linear-gradient(180deg, rgba(16, 20, 30, 0.62) 0%, rgba(18, 22, 33, 0.44) 36%, rgba(20, 24, 35, 0.86) 72%, #151923 100%);"
        />
        <img
          src="/themes/christmas/night-lantern.png"
          alt=""
          class="absolute top-3 right-3 w-[68px] opacity-90 pointer-events-none drop-shadow-[0_6px_18px_rgba(240,190,108,0.45)]"
        />
        <img
          src="/themes/christmas/mini-tree.png"
          alt=""
          class="absolute -bottom-3 -left-5 w-[132px] opacity-35 pointer-events-none"
        />
        <img
          src="/themes/christmas/gift-ornament.png"
          alt=""
          class="absolute -bottom-2 -right-3 w-[112px] opacity-40 pointer-events-none"
        />
      </template>
      <template v-else-if="ui.isCny">
        <img
          src="/themes/cny/night-courtyard-banner.jpg"
          alt=""
          class="absolute inset-0 w-full h-full object-cover object-top opacity-88"
        />
        <div
          class="absolute inset-0"
          style="background: linear-gradient(180deg, rgba(24, 13, 16, 0.50) 0%, rgba(28, 15, 18, 0.36) 36%, rgba(28, 16, 19, 0.88) 72%, #1A1113 100%);"
        />
        <img
          src="/themes/cny/palace-lantern.png"
          alt=""
          class="absolute top-2 right-3 w-[64px] opacity-92 pointer-events-none drop-shadow-[0_6px_18px_rgba(242,201,125,0.48)]"
        />
        <img
          src="/themes/cny/plum-corner.png"
          alt=""
          class="absolute -top-2 -left-4 w-[142px] opacity-45 pointer-events-none -scale-x-100"
        />
      </template>
      <template v-else>
        <div class="login-hero-beam" />
        <span class="sky-bubble b1" />
        <span class="sky-bubble b2" />
        <span class="sky-bubble b3" />
        <span class="sky-bubble b4" />
        <span class="sky-bubble b5" />
        <span class="sky-bubble b6" />
        <span class="sky-bubble b7" />
        <span class="sky-bubble b8" />
      </template>
      <div class="login-top-veil" />
    </div>

    <!-- Main Column -->
    <div class="relative z-10 w-full max-w-[390px] mx-auto px-5 pt-safe-screen pb-8 flex-1 flex flex-col">
      <div class="h-[96px] shrink-0" />

      <!-- Greeting + Perched Circular Avatar Medallion -->
      <div class="relative flex items-end justify-between px-1 pb-5 select-none">
        <div class="pb-1 pr-3 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="cute-hello-text" :class="{ 'text-[34px] tracking-[0.06em]': ui.isCny }">
              {{ ui.isCny ? '新春好' : ui.isChristmas ? 'Merry' : 'Hello' }}
            </span>
            <span class="cute-hello-bang" :class="{ 'text-[34px]': ui.isCny }">!</span>
          </div>
          <p
            class="text-[13.5px] mt-2 font-medium tracking-[0.02em]"
            :style="{ color: ui.themeConfig.login.subtitleColor }"
          >
            {{
              ui.isCny
                ? '岁朝红金 · 愿新岁妆造红火顺遂 🧧'
                : ui.isChristmas
                  ? '圣诞星夜 · 欢迎回到晴记冬日手账 ❄'
                  : '很高兴认识您，欢迎来到晴记'
            }}
          </p>
        </div>

        <!-- Circular Avatar Perched Elegantly Above the Right Tab -->
        <div class="relative shrink-0 -mb-7 mr-1 z-20">
          <div class="login-avatar-glow" aria-hidden="true" />
          <div class="login-avatar-frame relative">
            <StudioAvatar :src="savedAvatar" :size="82" rounded-class="rounded-full" />
            <img
              v-if="ui.isChristmas"
              src="/themes/christmas/santa-hat.png"
              alt=""
              class="pointer-events-none absolute -top-[24px] -right-[10px] w-[52px] h-[52px] object-contain drop-shadow-[0_3px_6px_rgba(150,35,55,0.28)]"
            />
            <img
              v-else-if="ui.isCny"
              src="/themes/cny/lucky-bow.png"
              alt=""
              class="pointer-events-none absolute -top-[22px] -right-[10px] w-[50px] h-[50px] object-contain drop-shadow-[0_4px_8px_rgba(130,20,28,0.45)]"
            />
          </div>
          <div class="login-avatar-reflection" aria-hidden="true" />
          <svg
            class="pointer-events-none absolute -right-2 -top-1 w-4 h-4 login-sparkle"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path d="M10 1L11.8 7.2L18 9L11.8 10.8L10 17L8.2 10.8L2 9L8.2 7.2L10 1Z" fill="#FFFFFF" />
          </svg>
        </div>
      </div>

      <!-- Seamless Translucent Frosted-Glass Curved Folder-Tab Card -->
      <div class="login-glass-card relative z-10 overflow-hidden rounded-[26px]">
        <svg
          class="pointer-events-none absolute inset-0 w-full h-full z-0"
          viewBox="0 0 360 400"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <template v-if="mode === 'login'">
            <path
              d="M160,0 L360,0 L360,54 L222,54 C190,54 186,0 160,0 Z"
              :fill="ui.themeConfig.login.inactiveTabFill"
            />
            <path
              d="M0,400 L0,26 Q0,0 26,0 L160,0 C186,0 190,54 222,54 L360,54 L360,400 Z"
              :fill="ui.themeConfig.login.activeTabFill"
            />
          </template>
          <template v-else>
            <path
              d="M0,0 L200,0 C174,0 170,54 138,54 L0,54 Z"
              :fill="ui.themeConfig.login.inactiveTabFill"
            />
            <path
              d="M0,400 L0,54 L138,54 C170,54 174,0 200,0 L334,0 Q360,0 360,26 L360,400 Z"
              :fill="ui.themeConfig.login.activeTabFill"
            />
          </template>
        </svg>

        <!-- Folder Tab Buttons -->
        <div class="relative z-10 flex h-[54px]">
          <button
            type="button"
            class="flex-1 flex items-center justify-center text-[15.5px] transition-colors"
            :class="mode === 'login' ? 'font-semibold text-ink' : 'font-medium text-ink-secondary'"
            @click="switchMode('login')"
          >
            <span>账号登录</span>
          </button>

          <button
            type="button"
            class="flex-1 flex items-center justify-center text-[15.5px] transition-colors"
            :class="mode === 'register' ? 'font-semibold text-ink' : 'font-medium text-ink-secondary'"
            @click="switchMode('register')"
          >
            <span>注册账号</span>
          </button>
        </div>

        <!-- Form Body -->
        <form class="relative z-10 px-6 pt-5 pb-7 space-y-5" @submit.prevent="handleSubmit">
          <div>
            <label
              class="block text-[13.5px] font-semibold mb-2 pl-1"
              :style="{ color: ui.themeConfig.login.labelColor }"
            >
              账号
            </label>
            <div class="login-pill-field">
              <input
                v-model.trim="form.username"
                type="text"
                autocomplete="username"
                placeholder="请输入账号"
                class="login-pill-input"
              />
            </div>
          </div>

          <div>
            <label
              class="block text-[13.5px] font-semibold mb-2 pl-1"
              :style="{ color: ui.themeConfig.login.labelColor }"
            >
              密码
            </label>
            <div class="login-pill-field">
              <input
                v-model="form.password"
                :type="showPwd ? 'text' : 'password'"
                autocomplete="current-password"
                :placeholder="mode === 'register' ? '请设置 6 位以上密码' : '请输入密码'"
                class="login-pill-input pr-2"
              />
              <button
                type="button"
                class="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted active:opacity-80 transition-colors shrink-0"
                :aria-label="showPwd ? '隐藏密码' : '显示密码'"
                @click.prevent="showPwd = !showPwd"
              >
                <IconLashEyeClosed v-if="showPwd" :size="16" />
                <IconLashEyeOpen v-else :size="16" />
              </button>
            </div>
          </div>

          <p
            v-if="errorMsg"
            class="text-[12.5px] text-status-danger-text bg-status-danger-bg border border-status-danger-text/25 px-4 py-2 rounded-full text-center"
          >
            {{ errorMsg }}
          </p>

          <div class="pt-1">
            <button
              type="submit"
              :disabled="loading"
              class="btn-rose w-full h-[50px] rounded-full text-white text-[15.5px] font-semibold tracking-[0.12em] disabled:opacity-60 pressable"
            >
              {{ loading ? '请稍候...' : mode === 'login' ? '登录' : '注册并进入' }}
            </button>
          </div>
        </form>
      </div>

      <div class="mt-auto pt-8 text-center select-none">
        <p class="text-[11.5px] text-ink-muted tracking-[0.06em]">
          每一场双向奔赴 · 都值得被温柔记录
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { IconLashEyeClosed, IconLashEyeOpen } from '@/components/icons/BeautyIcons';
import StudioAvatar from '@/components/StudioAvatar.vue';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();

const savedAvatar = ref<string>(localStorage.getItem('ms_last_avatar') || 'preset:ribbon');
const mode = ref<'login' | 'register'>('login');
const loading = ref(false);
const showPwd = ref(false);
const errorMsg = ref('');

const form = reactive({
  username: '',
  password: '',
});

function switchMode(target: 'login' | 'register') {
  mode.value = target;
  errorMsg.value = '';
}

async function handleSubmit() {
  errorMsg.value = '';
  if (!form.username || !form.password) {
    errorMsg.value = '请输入账号与密码';
    return;
  }
  loading.value = true;
  try {
    if (mode.value === 'login') {
      await auth.login(form.username, form.password);
    } else {
      await auth.register({
        username: form.username,
        password: form.password,
      });
    }
    const redirect = (route.query.redirect as string) || '/calendar';
    router.replace(redirect);
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.error || '操作失败，请重试';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  background: transparent;
}

.login-full-bg {
  position: fixed;
  inset: 0;
  background: linear-gradient(
    180deg,
    var(--c-page-bg) 0%,
    rgb(var(--c-brand-soft)) 30%,
    rgb(var(--c-brand-light) / 0.72) 55%,
    rgb(var(--c-brand-soft)) 80%,
    var(--c-page-bg) 100%
  );
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}
.login-full-bg.is-dark-surface {
  background: linear-gradient(180deg, var(--c-page-bg) 0%, rgb(var(--c-surface)) 50%, var(--c-page-bg) 100%);
}

.login-top-veil {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 82px;
  background: linear-gradient(180deg, var(--c-page-bg) 0%, rgb(var(--c-canvas) / 0.80) 30%, rgb(var(--c-canvas) / 0) 100%);
  pointer-events: none;
}

.login-hero-beam {
  position: absolute;
  top: -22%;
  left: -18%;
  width: 90%;
  height: 95%;
  background: linear-gradient(
    132deg,
    rgba(255, 255, 255, 0.32) 0%,
    rgba(255, 255, 255, 0.08) 52%,
    rgba(255, 255, 255, 0) 72%
  );
  transform: rotate(-12deg);
}

.cute-hello-text,
.cute-hello-bang {
  font-family: ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Nunito', 'PingFang SC', sans-serif;
  font-size: 42px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.03em;
  color: rgb(var(--c-brand-deep));
  text-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}
.cute-hello-bang {
  display: inline-block;
  transform: rotate(8deg) translateY(-1px);
}
.login-theme-christmas .cute-hello-text,
.login-theme-christmas .cute-hello-bang,
.login-theme-cny .cute-hello-text,
.login-theme-cny .cute-hello-bang {
  color: #F6DCAB;
  -webkit-text-stroke: 1px rgba(255, 240, 210, 0.55);
  text-shadow:
    0 6px 20px rgba(235, 191, 124, 0.38),
    0 2px 6px rgba(0, 0, 0, 0.55);
}

.sky-bubble {
  position: absolute;
  border-radius: 9999px;
  background: radial-gradient(
    circle at 32% 28%,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(255, 255, 255, 0.22) 55%,
    rgba(255, 255, 255, 0.04) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.55);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.is-dark-surface .sky-bubble {
  background: radial-gradient(
    circle at 32% 28%,
    rgba(255, 255, 255, 0.12) 0%,
    rgba(255, 255, 255, 0.04) 55%,
    rgba(255, 255, 255, 0) 100%
  );
  border-color: rgba(255, 255, 255, 0.10);
}

.sky-bubble.b1 { width: 68px; height: 68px; top: 8%; right: 10%; animation: bubbleDriftA 13s ease-in-out infinite alternate; }
.sky-bubble.b2 { width: 38px; height: 38px; top: 15%; left: 14%; animation: bubbleDriftB 11s ease-in-out infinite alternate; }
.sky-bubble.b3 { width: 22px; height: 22px; top: 7%; left: 50%; animation: bubbleDriftA 9.5s ease-in-out 1.2s infinite alternate; }
.sky-bubble.b4 { width: 52px; height: 52px; top: 32%; left: -12px; opacity: 0.78; animation: bubbleDriftB 14s ease-in-out 0.6s infinite alternate; }
.sky-bubble.b5 { width: 18px; height: 18px; top: 22%; right: 32%; animation: bubbleDriftA 8.5s ease-in-out 2s infinite alternate; }
.sky-bubble.b6 { width: 44px; height: 44px; bottom: 12%; right: -8px; opacity: 0.68; animation: bubbleDriftB 12s ease-in-out 1.5s infinite alternate; }
.sky-bubble.b7 { width: 15px; height: 15px; top: 12%; left: 34%; opacity: 0.85; animation: bubbleDriftA 10s ease-in-out 0.4s infinite alternate; }
.sky-bubble.b8 { width: 32px; height: 32px; bottom: 8%; left: 12%; opacity: 0.62; animation: bubbleDriftA 12.5s ease-in-out 0.9s infinite alternate; }

@keyframes bubbleDriftA {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(10px, -16px, 0); }
}
@keyframes bubbleDriftB {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-10px, -14px, 0); }
}

.login-avatar-glow {
  position: absolute;
  inset: -10px;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 70%);
  filter: blur(6px);
  pointer-events: none;
}
.is-dark-surface .login-avatar-glow {
  background: radial-gradient(circle, rgb(var(--c-brand-deep) / 0.28) 0%, rgb(var(--c-brand-deep) / 0) 70%);
}

.login-avatar-frame {
  position: relative;
  padding: 4px;
  border-radius: 9999px;
  background: linear-gradient(145deg, rgb(var(--c-surface)) 0%, rgb(var(--c-brand-soft)) 55%, rgb(var(--c-brand-light)) 100%);
  box-shadow: 0 12px 26px -8px rgba(0, 0, 0, 0.22);
}

.login-avatar-reflection {
  position: absolute;
  left: 50%;
  bottom: -10px;
  transform: translateX(-50%);
  width: 64px;
  height: 12px;
  border-radius: 9999px;
  background: radial-gradient(ellipse, rgba(0, 0, 0, 0.16) 0%, rgba(0, 0, 0, 0) 72%);
  filter: blur(4px);
  pointer-events: none;
}

.login-sparkle {
  animation: loginSparkle 4.8s ease-in-out infinite alternate;
}
@keyframes loginSparkle {
  0% { transform: translateY(0) scale(0.9); opacity: 0.75; }
  100% { transform: translateY(-3px) scale(1.1); opacity: 1; }
}

.login-glass-card {
  backdrop-filter: blur(26px) saturate(180%);
  -webkit-backdrop-filter: blur(26px) saturate(180%);
  border: 1px solid var(--t-card-border);
  box-shadow: var(--t-card-shadow);
}

.login-pill-field {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 14px 0 20px;
  border-radius: 9999px;
  background: var(--t-input-bg);
  border: 1px solid var(--t-input-border);
  transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
}
.login-pill-field:focus-within {
  background: var(--t-input-focus-bg);
  border-color: var(--t-input-focus-border);
  box-shadow: 0 0 0 3px var(--t-input-focus-ring);
}

.login-pill-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  background: transparent;
  border: none;
  outline: none;
  font-size: 14.5px;
  color: rgb(var(--c-ink));
}
.login-pill-input::placeholder {
  color: rgb(var(--c-ink-muted));
  font-weight: 400;
}
</style>
