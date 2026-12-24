<template>
  <div class="login-page relative h-full scroll-pane no-scrollbar overflow-x-hidden flex flex-col" :class="{ 'is-christmas': ui.isChristmas }">
    <!-- Full-Screen Canvas (Switches seamlessly to snowy golden bokeh Christmas Eve banner when active) -->
    <div class="login-full-bg" :class="{ 'is-christmas': ui.isChristmas }" aria-hidden="true">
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

    <!-- Main Column (Card shifted lower with airy upper sky) -->
    <div class="relative z-10 w-full max-w-[390px] mx-auto px-5 pt-safe-screen pb-8 flex-1 flex flex-col">
      <!-- Airy Upper Spacer Pushing Greeting + Card Comfortably Lower -->
      <div class="h-[96px] shrink-0" />

      <!-- Cute Chubby Bold Greeting + Perched Circular Avatar Medallion -->
      <div class="relative flex items-end justify-between px-1 pb-5 select-none">
        <div class="pb-1 pr-3 min-w-0">
          <!-- Custom Cute Chubby Rounded Vector Wordmark "Hello !" (100% consistent across iOS/Android/WeChat) -->
          <div class="flex items-center gap-1.5">
            <span class="cute-hello-text" :class="{ 'is-christmas': ui.isChristmas }">
              {{ ui.isChristmas ? 'Merry' : 'Hello' }}
            </span>
            <span class="cute-hello-bang" :class="{ 'is-christmas': ui.isChristmas }">!</span>
          </div>
          <p class="text-[13.5px] mt-2 font-medium tracking-[0.02em]" :class="ui.isChristmas ? 'text-[#EBD8C2]' : 'text-[#6E4956]'">
            {{ ui.isChristmas ? '圣诞星夜 · 欢迎回到晴记冬日手账 ❄' : '很高兴认识您，欢迎来到晴记' }}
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
        <!-- Single Unified Full-Card SVG Backdrop (Non-overlapping complementary paths -> 100% identical color from active tab to card bottom!) -->
        <svg
          class="pointer-events-none absolute inset-0 w-full h-full z-0"
          viewBox="0 0 360 400"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <template v-if="mode === 'login'">
            <!-- Non-overlapping Inactive Right Tab -->
            <path
              d="M160,0 L360,0 L360,54 L222,54 C190,54 186,0 160,0 Z"
              :fill="ui.isChristmas ? 'rgba(18, 22, 34, 0.56)' : 'rgba(255, 236, 243, 0.34)'"
            />
            <!-- Active Left Tab + Full Card Body (Single uniform translucent glass fill) -->
            <path
              d="M0,400 L0,26 Q0,0 26,0 L160,0 C186,0 190,54 222,54 L360,54 L360,400 Z"
              :fill="ui.isChristmas ? 'rgba(26, 32, 46, 0.86)' : 'rgba(255, 255, 255, 0.78)'"
            />
          </template>
          <template v-else>
            <!-- Non-overlapping Inactive Left Tab -->
            <path
              d="M0,0 L200,0 C174,0 170,54 138,54 L0,54 Z"
              :fill="ui.isChristmas ? 'rgba(18, 22, 34, 0.56)' : 'rgba(255, 236, 243, 0.34)'"
            />
            <!-- Active Right Tab + Full Card Body (Single uniform translucent glass fill) -->
            <path
              d="M0,400 L0,54 L138,54 C170,54 174,0 200,0 L334,0 Q360,0 360,26 L360,400 Z"
              :fill="ui.isChristmas ? 'rgba(26, 32, 46, 0.86)' : 'rgba(255, 255, 255, 0.78)'"
            />
          </template>
        </svg>

        <!-- Folder Tab Buttons -->
        <div class="relative z-10 flex h-[54px]">
          <button
            type="button"
            class="flex-1 flex items-center justify-center text-[15.5px] transition-colors"
            :class="
              ui.isChristmas
                ? mode === 'login' ? 'font-semibold text-[#F5EFE8]' : 'font-medium text-[#9DA5BA]'
                : mode === 'login' ? 'font-semibold text-[#3C2C32]' : 'font-medium text-[#7D5E69]'
            "
            @click="switchMode('login')"
          >
            <span>账号登录</span>
          </button>

          <button
            type="button"
            class="flex-1 flex items-center justify-center text-[15.5px] transition-colors"
            :class="
              ui.isChristmas
                ? mode === 'register' ? 'font-semibold text-[#F5EFE8]' : 'font-medium text-[#9DA5BA]'
                : mode === 'register' ? 'font-semibold text-[#3C2C32]' : 'font-medium text-[#7D5E69]'
            "
            @click="switchMode('register')"
          >
            <span>注册账号</span>
          </button>
        </div>

        <!-- Translucent Glass Form Body (Clean 2-Field Layout for Both Login & Register) -->
        <form class="relative z-10 px-6 pt-5 pb-7 space-y-5" @submit.prevent="handleSubmit">
          <!-- Field 1: Username -->
          <div>
            <label
              class="block text-[13.5px] font-semibold mb-2 pl-1"
              :class="ui.isChristmas ? 'text-[#EBD8C2]' : 'text-[#3F3036]'"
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

          <!-- Field 2: Password -->
          <div>
            <label
              class="block text-[13.5px] font-semibold mb-2 pl-1"
              :class="ui.isChristmas ? 'text-[#EBD8C2]' : 'text-[#3F3036]'"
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
                class="w-8 h-8 rounded-full flex items-center justify-center text-[#AD959E] active:bg-white/80 active:text-[#C47E91] transition-colors shrink-0"
                :aria-label="showPwd ? '隐藏密码' : '显示密码'"
                @click.prevent="showPwd = !showPwd"
              >
                <IconLashEyeClosed v-if="showPwd" :size="16" />
                <IconLashEyeOpen v-else :size="16" />
              </button>
            </div>
          </div>

          <!-- Inline Soft Error Pill -->
          <p
            v-if="errorMsg"
            class="text-[12.5px] text-status-danger-text bg-white/85 border border-[#F2D6DE] px-4 py-2 rounded-full text-center"
          >
            {{ errorMsg }}
          </p>

          <!-- Full-Width Soft Blush-Rose Pill Submit CTA -->
          <div class="pt-1">
            <button
              type="submit"
              :disabled="loading"
              class="login-cta-btn w-full h-[50px] rounded-full text-white text-[15.5px] font-semibold tracking-[0.12em] disabled:opacity-60 pressable"
            >
              {{ loading ? '请稍候...' : mode === 'login' ? '登录' : '注册并进入' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Subtle Editorial Footer Whisper -->
      <div class="mt-auto pt-8 text-center select-none">
        <p class="text-[11.5px] text-[#9E7E89] tracking-[0.06em]">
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

/* Full-Screen Pale Pastel Blush-Pink Gradient Canvas (Seamless #FDF5F8 top matching iOS status bar) */
.login-full-bg {
  position: fixed;
  inset: 0;
  background: linear-gradient(
    180deg,
    #FDF5F8 0%,
    #F6DCE6 22%,
    #EFC8D7 48%,
    #F7E2EA 76%,
    #FDF4F7 100%
  );
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.login-top-veil {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 84px;
  background: linear-gradient(
    180deg,
    #FDF5F8 0%,
    rgba(253, 245, 248, 0.85) 28%,
    rgba(253, 245, 248, 0) 100%
  );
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
    rgba(255, 255, 255, 0.34) 0%,
    rgba(255, 255, 255, 0.1) 52%,
    rgba(255, 255, 255, 0) 72%
  );
  transform: rotate(-12deg);
}

/* Cute Chubby Rounded Heavy Display Typography for "Hello !" */
.cute-hello-text {
  font-family: ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Nunito', 'PingFang SC', sans-serif;
  font-size: 42px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.03em;
  color: #FFFFFF;
  -webkit-text-stroke: 1.5px #FFFFFF;
  paint-order: stroke fill;
  text-shadow:
    0 4px 14px rgba(176, 108, 130, 0.28),
    0 1px 2px rgba(176, 108, 130, 0.18);
}

.cute-hello-bang {
  display: inline-block;
  font-family: ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Nunito', sans-serif;
  font-size: 42px;
  font-weight: 900;
  line-height: 1;
  color: #FFFFFF;
  -webkit-text-stroke: 1.5px #FFFFFF;
  paint-order: stroke fill;
  transform: rotate(8deg) translateY(-1px);
  text-shadow:
    0 4px 14px rgba(176, 108, 130, 0.28),
    0 1px 2px rgba(176, 108, 130, 0.18);
}

/* Dreamy Floating Translucent Pastel Bubbles (Pure translate3d, zero box-shadow -> silky smooth forever) */
.sky-bubble {
  position: absolute;
  border-radius: 9999px;
  background: radial-gradient(
    circle at 32% 28%,
    rgba(255, 255, 255, 0.76) 0%,
    rgba(255, 255, 255, 0.26) 55%,
    rgba(255, 240, 246, 0.08) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.6);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.sky-bubble.b1 {
  width: 68px;
  height: 68px;
  top: 8%;
  right: 10%;
  animation: bubbleDriftA 13s ease-in-out infinite alternate;
}
.sky-bubble.b2 {
  width: 38px;
  height: 38px;
  top: 15%;
  left: 14%;
  animation: bubbleDriftB 11s ease-in-out infinite alternate;
}
.sky-bubble.b3 {
  width: 22px;
  height: 22px;
  top: 7%;
  left: 50%;
  animation: bubbleDriftA 9.5s ease-in-out 1.2s infinite alternate;
}
.sky-bubble.b4 {
  width: 52px;
  height: 52px;
  top: 32%;
  left: -12px;
  opacity: 0.78;
  animation: bubbleDriftB 14s ease-in-out 0.6s infinite alternate;
}
.sky-bubble.b5 {
  width: 18px;
  height: 18px;
  top: 22%;
  right: 32%;
  animation: bubbleDriftA 8.5s ease-in-out 2s infinite alternate;
}
.sky-bubble.b6 {
  width: 44px;
  height: 44px;
  bottom: 12%;
  right: -8px;
  opacity: 0.68;
  animation: bubbleDriftB 12s ease-in-out 1.5s infinite alternate;
}
.sky-bubble.b7 {
  width: 15px;
  height: 15px;
  top: 12%;
  left: 34%;
  opacity: 0.85;
  animation: bubbleDriftA 10s ease-in-out 0.4s infinite alternate;
}
.sky-bubble.b8 {
  width: 32px;
  height: 32px;
  bottom: 8%;
  left: 12%;
  opacity: 0.62;
  animation: bubbleDriftA 12.5s ease-in-out 0.9s infinite alternate;
}

@keyframes bubbleDriftA {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(10px, -16px, 0);
  }
}

@keyframes bubbleDriftB {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(-10px, -14px, 0);
  }
}

.login-avatar-glow {
  position: absolute;
  inset: -10px;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 70%);
  filter: blur(6px);
  pointer-events: none;
}

.login-avatar-frame {
  position: relative;
  padding: 4px;
  border-radius: 9999px;
  background: linear-gradient(145deg, #FFFFFF 0%, #FCEBF0 55%, #F2D1DC 100%);
  box-shadow:
    0 12px 26px -8px rgba(168, 108, 128, 0.34),
    inset 0 1px 1px rgba(255, 255, 255, 0.96);
}

.login-avatar-reflection {
  position: absolute;
  left: 50%;
  bottom: -10px;
  transform: translateX(-50%);
  width: 64px;
  height: 12px;
  border-radius: 9999px;
  background: radial-gradient(ellipse, rgba(196, 134, 154, 0.28) 0%, rgba(196, 134, 154, 0) 72%);
  filter: blur(4px);
  pointer-events: none;
}

.login-sparkle {
  animation: loginSparkle 4.8s ease-in-out infinite alternate;
}

@keyframes loginSparkle {
  0% {
    transform: translateY(0) scale(0.9);
    opacity: 0.75;
  }
  100% {
    transform: translateY(-3px) scale(1.1);
    opacity: 1;
  }
}

/* Frosted Translucent Liquid Glass Card */
.login-glass-card {
  backdrop-filter: blur(26px) saturate(180%);
  -webkit-backdrop-filter: blur(26px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 24px 48px -18px rgba(182, 118, 140, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.login-pill-field {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 14px 0 20px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(242, 222, 229, 0.9);
  transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
}

.login-pill-field:focus-within {
  background: rgba(255, 255, 255, 0.96);
  border-color: #E7BAC7;
  box-shadow: 0 0 0 3px rgba(231, 186, 199, 0.24);
}

.login-pill-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  background: transparent;
  border: none;
  outline: none;
  font-size: 14.5px;
  color: #3A2D32;
}

.login-pill-input::placeholder {
  color: #BA9FA8;
  font-weight: 400;
}

.login-full-bg.is-christmas {
  background: linear-gradient(180deg, #131722 0%, #171D2C 52%, #141822 100%);
}
.login-full-bg.is-christmas .login-top-veil {
  background: linear-gradient(
    180deg,
    #151923 0%,
    rgba(21, 25, 35, 0.72) 28%,
    rgba(21, 25, 35, 0) 100%
  );
}
.cute-hello-text.is-christmas,
.cute-hello-bang.is-christmas {
  color: #F6DCAB;
  -webkit-text-stroke: 1px rgba(255, 240, 210, 0.65);
  text-shadow:
    0 6px 20px rgba(235, 191, 124, 0.35),
    0 2px 6px rgba(0, 0, 0, 0.5);
}
.login-page.is-christmas .login-glass-card {
  border: 1px solid rgba(235, 191, 124, 0.26);
  box-shadow:
    0 24px 52px -16px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(255, 240, 210, 0.14);
}
.login-page.is-christmas .login-avatar-frame {
  background: linear-gradient(145deg, #F0C686 0%, #C4465D 55%, #3B2430 100%);
  box-shadow:
    0 12px 28px -6px rgba(0, 0, 0, 0.56),
    0 0 18px rgba(235, 191, 124, 0.25);
}
.login-page.is-christmas .login-pill-field {
  background: rgba(16, 20, 31, 0.88);
  border: 1px solid rgba(235, 191, 124, 0.24);
}
.login-page.is-christmas .login-pill-field:focus-within {
  background: rgba(23, 29, 43, 0.96);
  border-color: rgba(235, 191, 124, 0.58);
  box-shadow: 0 0 0 3px rgba(235, 191, 124, 0.16);
}
.login-page.is-christmas .login-pill-input {
  color: #F5EFE8;
}
.login-page.is-christmas .login-pill-input::placeholder {
  color: #7D869E;
}

.login-cta-btn {
  background: linear-gradient(92deg, #EAB7C7 0%, #DF9DB1 52%, #D78FA5 100%);
  box-shadow:
    0 12px 24px -10px rgba(206, 132, 155, 0.62),
    inset 0 1px 0 rgba(255, 255, 255, 0.45);
  transition: transform 140ms ease, box-shadow 180ms ease, opacity 160ms ease;
}
.login-page.is-christmas .login-cta-btn {
  background: linear-gradient(92deg, #E25B72 0%, #C43A52 54%, #A6283E 100%);
  box-shadow:
    0 12px 26px -8px rgba(218, 72, 98, 0.58),
    inset 0 1px 0 rgba(255, 236, 206, 0.38);
}

.login-cta-btn:active {
  transform: scale(0.985);
}
</style>
