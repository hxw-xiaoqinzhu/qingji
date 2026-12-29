<template>
  <div
    class="login-page relative h-full scroll-pane no-scrollbar overflow-x-hidden flex flex-col"
    :class="[`login-theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface }]"
  >
    <!-- Full-Screen Editorial Atmospheric Backdrop (Adapts seamlessly across all 10 themes) -->
    <div
      class="login-full-bg"
      :class="[`login-theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface }]"
      aria-hidden="true"
    >
      <!-- Midnight Christmas Layered Backdrop -->
      <template v-if="ui.isChristmas">
        <img
          src="/themes/christmas/night-village-banner.jpg"
          alt=""
          class="absolute inset-0 w-full h-full object-cover object-top opacity-85"
        />
        <div
          class="absolute inset-0"
          style="background: linear-gradient(180deg, rgba(16, 20, 30, 0.42) 0%, rgba(18, 22, 33, 0.56) 44%, rgba(20, 24, 35, 0.90) 76%, #151923 100%);"
        />
        <img
          src="/themes/christmas/night-lantern.png"
          alt=""
          class="login-sway absolute top-2 right-3 w-[68px] opacity-90 pointer-events-none drop-shadow-[0_6px_18px_rgba(240,190,108,0.48)]"
        />
        <img
          src="/themes/christmas/mini-tree.png"
          alt=""
          class="absolute -bottom-3 -left-4 w-[132px] opacity-40 pointer-events-none"
        />
        <img
          src="/themes/christmas/gift-ornament.png"
          alt=""
          class="absolute -bottom-2 -right-3 w-[112px] opacity-45 pointer-events-none"
        />
      </template>

      <!-- Modern Neo-Chinese New Year Layered Backdrop (100% Seamless Fireworks Sky + Firecrackers + Silk Palace Lanterns + Embossed Gold Clouds + Guochao Lion) -->
      <template v-else-if="ui.isCny">
        <img
          src="/themes/cny/fireworks-bg.jpg"
          alt=""
          class="absolute inset-0 w-full h-full object-cover object-top opacity-95"
        />
        <div
          class="absolute inset-0"
          style="background: linear-gradient(180deg, rgba(48, 5, 10, 0.14) 0%, rgba(36, 5, 9, 0.36) 46%, rgba(22, 4, 7, 0.78) 80%, #160407 100%);"
        />
        <!-- Top-Left Slim Lacquer Firecrackers -->
        <img
          src="/themes/cny/firecrackers.png"
          alt=""
          class="login-sway-slow absolute -top-1 -left-2 w-[66px] opacity-85 pointer-events-none drop-shadow-[0_8px_18px_rgba(22,2,4,0.52)]"
        />
        <!-- Top-Right Paired Glowing Silk Palace Lanterns -->
        <img
          src="/themes/cny/red-lanterns.png"
          alt=""
          class="login-sway absolute -top-1 -right-2 w-[120px] opacity-90 pointer-events-none drop-shadow-[0_8px_22px_rgba(246,196,102,0.40)]"
        />
        <!-- Subtle Mid-Right Silky Willow Firework Glow -->
        <img
          src="/themes/cny/fireworks-burst.png"
          alt=""
          class="absolute top-[22%] -right-10 w-[156px] opacity-35 pointer-events-none"
        />
        <!-- Lower Horizon Whisper-Fine Gold-Foil Auspicious Clouds -->
        <img
          src="/themes/cny/auspicious-clouds.png"
          alt=""
          class="absolute bottom-[8px] left-1/2 -translate-x-1/2 w-[112%] max-w-none opacity-55 pointer-events-none"
        />
        <!-- Sculpted Guochao Auspicious Lion Charm at Bottom-Right -->
        <img
          src="/themes/cny/nian-beast.png"
          alt=""
          class="absolute -bottom-2 -right-1 w-[104px] opacity-90 pointer-events-none drop-shadow-[0_8px_18px_rgba(14,2,4,0.52)]"
        />
      </template>

      <!-- Spring Sakura Layered Backdrop (春日樱吹雪) -->
      <template v-else-if="ui.isSakura">
        <div
          class="absolute inset-0"
          style="background: linear-gradient(180deg, #FCEEF3 0%, #FDF4F7 52%, #FAECF2 100%);"
        />
        <img
          src="/themes/sakura/stage-top.jpg"
          alt=""
          class="absolute top-0 left-0 right-0 w-full h-auto opacity-95 pointer-events-none"
        />
      </template>

      <!-- Midsummer Starlight Backdrop (仲夏星河) -->
      <template v-else-if="ui.isStarlight">
        <div
          class="absolute inset-0"
          style="background: linear-gradient(180deg, #0D1224 0%, #101730 56%, #0A0F1E 100%);"
        />
        <img
          src="/themes/starlight/stage-top.jpg?v=2"
          alt=""
          class="absolute top-0 left-0 right-0 w-full h-[260px] object-cover object-top opacity-88 pointer-events-none"
          style="-webkit-mask-image: linear-gradient(180deg, black 0%, black 56%, transparent 100%); mask-image: linear-gradient(180deg, black 0%, black 56%, transparent 100%);"
        />
      </template>

      <!-- All 8 Curated Daily Themes: Minimalist Architectural Silk Aurora Mesh -->
      <template v-else>
        <div class="login-aurora-orb orb-a" />
        <div class="login-aurora-orb orb-b" />
        <div class="login-aurora-orb orb-c" />
        <div class="login-silk-beam" />
        <div class="login-grid-veil" />
      </template>

      <div class="login-top-veil" />
    </div>

    <!-- Centered Editorial Content Column -->
    <div class="relative z-10 w-full max-w-[390px] mx-auto px-5 pt-safe-screen pb-8 flex-1 flex flex-col justify-center">
      <!-- Clean Editorial Brand Header (No crown circle across ALL themes) -->
      <header class="px-1 mb-6 select-none">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full login-eyebrow-pill mb-4">
          <span class="w-1.5 h-1.5 rounded-full login-eyebrow-dot" />
          <span class="text-[11px] font-semibold tracking-[0.14em] uppercase">
            {{
              ui.isSakura
                ? '春日樱吹雪 · 限定皮肤'
                : ui.isStarlight
                  ? '仲夏星河 · 限定皮肤'
                  : ui.isCny
                    ? '春节限定 · 喜庆红金'
                    : ui.isChristmas
                      ? '圣诞星夜 · 冬日限定'
                      : 'QINGJI · ATELIER'
            }}
          </span>
        </div>

        <div class="flex items-baseline gap-2.5">
          <h1
            class="login-display-title"
            :class="{
              'is-festive-gold': ui.isCny || ui.isChristmas || ui.isStarlight,
            }"
          >
            {{
              ui.isSakura
                ? '春日樱吹雪 · 晴记'
                : ui.isStarlight
                  ? '仲夏星河 · 晴记'
                  : ui.isCny
                    ? '新春好 · 晴记'
                    : ui.isChristmas
                      ? '冬日星夜 · 晴记'
                      : mode === 'login'
                        ? '欢迎回到晴记'
                        : '开启晴记手账'
            }}
          </h1>
        </div>

        <p
          class="text-[13.5px] mt-2 font-normal leading-relaxed tracking-[0.02em]"
          :style="{ color: ui.themeConfig.login.subtitleColor }"
        >
          {{
            ui.isSakura
              ? '樱雪微风拂春晨，愿每场妆造轻盈浪漫'
              : ui.isStarlight
                ? '仲夏银河伴流萤，记录每一次闪耀高光'
                : ui.isCny
                  ? '漫天烟花伴岁朝，愿新岁每场妆造红火顺遂'
                  : ui.isChristmas
                    ? '星夜灯火温柔落雪，轻点开启你的私人美妆手账'
                    : mode === 'login'
                      ? '私人美妆工作室档期、客户与营收手账'
                      : '一分钟创建你的专属美妆工作室日程空间'
          }}
        </p>
      </header>

      <!-- Architectural Frosted Glass Auth Card -->
      <section class="login-glass-card relative z-10 rounded-[28px] p-5 sm:p-6">
        <div class="login-card-sheen" aria-hidden="true" />

        <!-- iOS-Style Smooth Sliding Segmented Control -->
        <div class="login-segment-track relative grid grid-cols-2 p-1 rounded-[16px] mb-6">
          <span
            class="login-segment-thumb"
            :style="{ transform: mode === 'login' ? 'translateX(0%)' : 'translateX(100%)' }"
            aria-hidden="true"
          />
          <button
            type="button"
            class="relative z-10 h-[38px] text-[14px] transition-colors rounded-[12px]"
            :class="mode === 'login' ? 'font-semibold text-ink' : 'font-medium text-ink-muted'"
            @click="switchMode('login')"
          >
            账号登录
          </button>
          <button
            type="button"
            class="relative z-10 h-[38px] text-[14px] transition-colors rounded-[12px]"
            :class="mode === 'register' ? 'font-semibold text-ink' : 'font-medium text-ink-muted'"
            @click="switchMode('register')"
          >
            注册账号
          </button>
        </div>

        <!-- Form Body -->
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label
              class="block text-[12px] font-medium mb-1.5 pl-1 tracking-[0.04em]"
              :style="{ color: ui.themeConfig.login.labelColor }"
            >
              账号
            </label>
            <div class="login-input-shell">
              <User class="w-[17px] h-[17px] text-ink-muted shrink-0 mr-2.5" />
              <input
                v-model.trim="form.username"
                type="text"
                autocomplete="username"
                placeholder="请输入账号名"
                class="login-clean-input"
              />
            </div>
          </div>

          <div>
            <label
              class="block text-[12px] font-medium mb-1.5 pl-1 tracking-[0.04em]"
              :style="{ color: ui.themeConfig.login.labelColor }"
            >
              密码
            </label>
            <div class="login-input-shell">
              <Lock class="w-[17px] h-[17px] text-ink-muted shrink-0 mr-2.5" />
              <input
                v-model="form.password"
                :type="showPwd ? 'text' : 'password'"
                :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
                :placeholder="mode === 'register' ? '请设置 6 位以上密码' : '请输入登录密码'"
                class="login-clean-input pr-2"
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
            class="text-[12.5px] text-status-danger-text bg-status-danger-bg border border-status-danger-text/25 px-3.5 py-2 rounded-[14px] text-center"
          >
            {{ errorMsg }}
          </p>

          <div class="pt-2">
            <button
              type="submit"
              :disabled="loading"
              class="btn-rose w-full h-[50px] rounded-[16px] text-white text-[15px] font-semibold tracking-[0.08em] disabled:opacity-60 pressable inline-flex items-center justify-center gap-2"
            >
              <span>{{ loading ? '请稍候...' : mode === 'login' ? '立即进入' : '注册并进入' }}</span>
              <ArrowRight v-if="!loading" class="w-4 h-4" />
            </button>
          </div>
        </form>

        <!-- Subtle Capability Whisper Footer inside Card -->
        <div class="mt-5 pt-4 border-t border-brand/10 flex items-center justify-center gap-3 text-[11px] text-ink-muted select-none">
          <span>档期日历</span>
          <span class="opacity-45">·</span>
          <span>客户手账</span>
          <span class="opacity-45">·</span>
          <span>多端云同步</span>
        </div>
      </section>

      <!-- Poetic Brand Signature -->
      <footer class="mt-8 text-center select-none">
        <p class="text-[11.5px] text-ink-muted/85 tracking-[0.08em]">
          每一场双向奔赴 · 都值得被温柔记录
        </p>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ArrowRight, Lock, User } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { IconLashEyeClosed, IconLashEyeOpen } from '@/components/icons/BeautyIcons';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();

const mode = ref<'login' | 'register'>('login');
const loading = ref(false);
const showPwd = ref(false);
const errorMsg = ref('');

const form = reactive({
  username: '',
  password: '',
});

onMounted(() => {
  ui.setLoginThemeLocked(true);
});

onUnmounted(() => {
  if (route.path !== '/login') {
    ui.setLoginThemeLocked(false, true);
  }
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
    const rawRedirect = typeof route.query.redirect === 'string' ? route.query.redirect : '';
    const safeRedirect =
      rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/login')
        ? rawRedirect
        : '/calendar';
    router.replace(safeRedirect);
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
    rgb(var(--c-brand-soft) / 0.72) 44%,
    var(--c-page-bg) 100%
  );
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}
.login-full-bg.is-dark-surface {
  background: linear-gradient(180deg, var(--c-page-bg) 0%, rgb(var(--c-surface)) 54%, var(--c-page-bg) 100%);
}

.login-top-veil {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 76px;
  background: linear-gradient(180deg, var(--c-page-bg) 0%, rgb(var(--c-canvas) / 0.62) 34%, rgb(var(--c-canvas) / 0) 100%);
  pointer-events: none;
}
.login-theme-cny .login-top-veil,
.login-theme-sakura .login-top-veil,
.login-theme-starlight .login-top-veil {
  opacity: 0;
}

/* Architectural Silk Aurora Mesh for 8 Daily Themes */
.login-aurora-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(42px);
  pointer-events: none;
}
.login-aurora-orb.orb-a {
  width: 290px;
  height: 290px;
  top: -70px;
  right: -60px;
  background: radial-gradient(circle, rgb(var(--c-brand) / 0.20) 0%, rgb(var(--c-brand) / 0) 70%);
}
.login-aurora-orb.orb-b {
  width: 260px;
  height: 260px;
  top: 26%;
  left: -90px;
  background: radial-gradient(circle, rgb(var(--c-champagne) / 0.22) 0%, rgb(var(--c-champagne) / 0) 70%);
}
.login-aurora-orb.orb-c {
  width: 280px;
  height: 240px;
  bottom: -60px;
  right: -40px;
  background: radial-gradient(circle, rgb(var(--c-brand-light) / 0.36) 0%, rgb(var(--c-brand-light) / 0) 72%);
}
.is-dark-surface .login-aurora-orb.orb-a {
  background: radial-gradient(circle, rgb(var(--c-brand) / 0.22) 0%, rgb(var(--c-brand) / 0) 70%);
}
.is-dark-surface .login-aurora-orb.orb-b {
  background: radial-gradient(circle, rgb(var(--c-brand-deep) / 0.16) 0%, rgb(var(--c-brand-deep) / 0) 70%);
}
.is-dark-surface .login-aurora-orb.orb-c {
  background: radial-gradient(circle, rgb(var(--c-brand) / 0.14) 0%, rgb(var(--c-brand) / 0) 72%);
}

.login-silk-beam {
  position: absolute;
  top: -18%;
  left: -14%;
  width: 85%;
  height: 75%;
  background: linear-gradient(
    132deg,
    rgba(255, 255, 255, 0.42) 0%,
    rgba(255, 255, 255, 0.08) 46%,
    rgba(255, 255, 255, 0) 72%
  );
  transform: rotate(-10deg);
}
.is-dark-surface .login-silk-beam {
  background: linear-gradient(
    132deg,
    rgba(255, 255, 255, 0.06) 0%,
    rgba(255, 255, 255, 0.015) 46%,
    rgba(255, 255, 255, 0) 72%
  );
}

.login-grid-veil {
  position: absolute;
  inset: 0;
  opacity: 0.35;
  background-image: radial-gradient(rgb(var(--c-ink) / 0.08) 1px, transparent 1px);
  background-size: 24px 24px;
  -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.7) 0%, rgba(0, 0, 0, 0.15) 55%, transparent 100%);
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.7) 0%, rgba(0, 0, 0, 0.15) 55%, transparent 100%);
}
.is-dark-surface .login-grid-veil {
  opacity: 0.28;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px);
}

.login-sway {
  animation: loginGentleSway 5.6s ease-in-out infinite alternate;
  transform-origin: top center;
}
.login-sway-slow {
  animation: loginGentleSway 6.6s ease-in-out 0.6s infinite alternate;
  transform-origin: top center;
}
@keyframes loginGentleSway {
  0% { transform: rotate(-2.5deg); }
  100% { transform: rotate(2.5deg); }
}

/* Editorial Eyebrow & Title */
.login-eyebrow-pill {
  background: rgb(var(--c-surface) / 0.76);
  border: 1px solid var(--t-card-border);
  color: rgb(var(--c-brand-deep));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.08);
}
.login-eyebrow-dot {
  background: rgb(var(--c-brand));
  box-shadow: 0 0 8px rgb(var(--c-brand) / 0.65);
}
.login-theme-cny .login-eyebrow-pill,
.login-theme-christmas .login-eyebrow-pill {
  background: rgba(34, 8, 12, 0.62);
  border-color: rgba(245, 206, 126, 0.36);
  color: #F8D892;
}
.login-theme-cny .login-eyebrow-dot,
.login-theme-christmas .login-eyebrow-dot {
  background: #F5CE7E;
  box-shadow: 0 0 8px rgba(245, 206, 126, 0.8);
}

.login-display-title {
  font-size: 32px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: rgb(var(--c-ink));
}
.login-display-title.is-festive-gold {
  background: linear-gradient(180deg, #FFF7E0 0%, #F6D286 64%, #D99B3E 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 4px 16px rgba(245, 198, 102, 0.34));
  letter-spacing: 0.02em;
}

/* Frosted Glass Auth Card */
.login-glass-card {
  position: relative;
  overflow: hidden;
  background: var(--t-card-bg);
  backdrop-filter: blur(28px) saturate(180%);
  -webkit-backdrop-filter: blur(28px) saturate(180%);
  border: 1px solid var(--t-card-border);
  box-shadow: var(--t-card-shadow);
}
.login-theme-cny .login-glass-card {
  background: rgba(34, 8, 13, 0.72);
  border-color: rgba(242, 206, 138, 0.24);
  box-shadow:
    0 24px 48px -14px rgba(10, 1, 3, 0.70),
    inset 0 1px 0 rgba(255, 240, 204, 0.16);
}

.login-card-sheen {
  position: absolute;
  top: 0;
  left: 16px;
  right: 16px;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.65) 50%, transparent 100%);
  pointer-events: none;
}
.is-dark-surface .login-card-sheen {
  background: linear-gradient(90deg, transparent 0%, rgba(255, 236, 196, 0.26) 50%, transparent 100%);
}

/* Smooth Sliding Segmented Control */
.login-segment-track {
  background: rgb(var(--c-canvas) / 0.78);
  border: 1px solid var(--t-input-border);
}
.is-dark-surface .login-segment-track {
  background: rgba(0, 0, 0, 0.28);
}
.login-segment-thumb {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc(50% - 4px);
  border-radius: 12px;
  background: rgb(var(--c-surface));
  border: 1px solid var(--t-card-border);
  box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.12);
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}
.is-dark-surface .login-segment-thumb {
  background: rgb(var(--c-brand-soft));
  border-color: rgb(var(--c-brand-deep) / 0.28);
  box-shadow: 0 4px 14px -4px rgba(0, 0, 0, 0.42);
}

/* Crisp Icon-Prefixed Input Field */
.login-input-shell {
  display: flex;
  align-items: center;
  height: 50px;
  padding: 0 12px 0 15px;
  border-radius: 16px;
  background: var(--t-input-bg);
  border: 1px solid var(--t-input-border);
  transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
}
.login-input-shell:focus-within {
  background: var(--t-input-focus-bg);
  border-color: var(--t-input-focus-border);
  box-shadow: 0 0 0 3px var(--t-input-focus-ring);
}

.login-clean-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  background: transparent;
  border: none;
  outline: none;
  font-size: 14.5px;
  color: rgb(var(--c-ink));
}
.login-clean-input::placeholder {
  color: rgb(var(--c-ink-muted));
  font-weight: 400;
}
</style>
