<template>
  <div
    class="h-full flex flex-col overflow-hidden"
    :class="[`profile-theme-${ui.activeTheme}`, { 'profile-dark-surface': ui.isDarkSurface }]"
  >
    <!-- Scrollable Studio Workbench (Adaptive safe-area top spacing, no top header bar) -->
    <div
      class="scroll-pane no-scrollbar px-4 pb-8 space-y-4"
      style="padding-top: calc(var(--safe-top) + var(--nav-top-gap, 14px))"
    >
      <!-- In-Flow 1:1 Height-Reserved Skeleton while user profile loads -->
      <template v-if="!auth.user">
        <section class="hero-studio-card space-y-4">
          <div class="flex items-center gap-3.5">
            <div class="skeleton-box w-[68px] h-[68px] rounded-full shrink-0" />
            <div class="flex-1 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="skeleton-box h-5 w-28 rounded-lg" />
                <div class="skeleton-box h-6 w-14 rounded-full" />
              </div>
              <div class="skeleton-box h-3.5 w-44 rounded-full" />
            </div>
          </div>
          <div class="pt-3 border-t border-[#F1E1E7]/75 flex items-center justify-between">
            <div class="skeleton-box h-3 w-36 rounded-full" />
            <div class="skeleton-box h-3 w-24 rounded-full" />
          </div>
        </section>

        <section class="card-soft p-2.5 space-y-1">
          <div class="px-3 pt-1.5 pb-1"><div class="skeleton-box h-3 w-16 rounded-full" /></div>
          <div v-for="i in 4" :key="'ps1-' + i" class="px-2.5 py-3 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="skeleton-box w-9 h-9 rounded-[13px] shrink-0" />
              <div class="space-y-1.5">
                <div class="skeleton-box h-3.5 w-20 rounded-lg" />
                <div class="skeleton-box h-2.5 w-32 rounded-full" />
              </div>
            </div>
            <div class="skeleton-box w-4 h-4 rounded-full" />
          </div>
        </section>

        <section class="card-soft p-2.5 space-y-1">
          <div class="px-3 pt-1.5 pb-1"><div class="skeleton-box h-3 w-16 rounded-full" /></div>
          <div v-for="i in 2" :key="'ps2-' + i" class="px-2.5 py-3 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="skeleton-box w-9 h-9 rounded-[13px] shrink-0" />
              <div class="space-y-1.5">
                <div class="skeleton-box h-3.5 w-24 rounded-lg" />
                <div class="skeleton-box h-2.5 w-32 rounded-full" />
              </div>
            </div>
            <div class="skeleton-box w-4 h-4 rounded-full" />
          </div>
        </section>

        <section class="card-soft p-2.5 space-y-1">
          <div class="px-3 pt-1.5 pb-1"><div class="skeleton-box h-3 w-16 rounded-full" /></div>
          <div v-for="i in 3" :key="'ps3-' + i" class="px-2.5 py-3 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="skeleton-box w-9 h-9 rounded-[13px] shrink-0" />
              <div class="skeleton-box h-3.5 w-20 rounded-lg" />
            </div>
            <div class="skeleton-box w-4 h-4 rounded-full" />
          </div>
        </section>

        <div class="pt-1 pb-2">
          <div class="skeleton-box h-[46px] w-full rounded-full" />
        </div>
      </template>

      <template v-else>
      <!-- Editorial Couture Studio Hero Card (Tap to customize avatar, nickname & playful quote) -->
      <section
        class="hero-studio-card relative overflow-hidden stagger-item pressable cursor-pointer"
        :class="[`hero-theme-${ui.activeTheme}`, { 'is-christmas': ui.isChristmas, 'is-cny': ui.isCny }]"
        @click="openProfileEditor"
      >
        <!-- Dior Candlelit Bridal Vanity Hero Art (Midnight Christmas OR Imperial CNY) -->
        <template v-if="ui.isChristmas">
          <img
            src="/themes/christmas/night-vanity-hero.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-80"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(96deg, rgba(22, 26, 38, 0.96) 0%, rgba(22, 26, 38, 0.84) 56%, rgba(22, 26, 38, 0.24) 100%);"
          />
        </template>
        <template v-else-if="ui.isSakura">
          <img
            src="/themes/sakura/card-profile.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <template v-else-if="ui.isStarlight">
          <img
            src="/themes/starlight/card-profile.jpg?v=2"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(180deg, rgba(11, 17, 38, 0) 54%, rgba(11, 17, 38, 0.72) 100%);"
          />
        </template>
        <template v-else-if="ui.isCny">
          <img
            src="/themes/cny/card-profile.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(96deg, rgba(255, 250, 239, 0.92) 0%, rgba(255, 245, 226, 0.65) 54%, rgba(255, 245, 226, 0.04) 100%);"
          />
        </template>
        <template v-else>
          <div class="hero-orb hero-orb-1" aria-hidden="true" />
          <div class="hero-orb hero-orb-2" aria-hidden="true" />
          <svg
            class="pointer-events-none absolute right-3 top-2.5 w-16 h-16 opacity-[0.45]"
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
          >
            <path d="M52 12L54.8 21.2L64 24L54.8 26.8L52 36L49.2 26.8L40 24L49.2 21.2L52 12Z" :fill="ui.themeConfig.profileSparkles[0]" />
            <path d="M26 42L27.6 47.4L33 49L27.6 50.6L26 56L24.4 50.6L19 49L24.4 47.4L26 42Z" :fill="ui.themeConfig.profileSparkles[1]" />
            <circle cx="62" cy="48" r="2.2" :fill="ui.themeConfig.profileSparkles[2]" />
          </svg>
        </template>

        <div class="relative z-10">
          <div class="flex items-center gap-3.5">
            <!-- Double-Ring Circular Couture Avatar Frame (+ Festive Wreath in Christmas & CNY!) -->
            <div class="relative shrink-0">
              <img
                v-if="ui.isChristmas"
                src="/themes/christmas/gingerbread-wreath.png"
                alt=""
                class="pointer-events-none absolute -inset-[12px] w-[92px] h-[92px] max-w-none object-contain z-20 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
              />
              <img
                v-else-if="ui.isCny"
                src="/themes/cny/avatar-wreath.png"
                alt=""
                class="pointer-events-none absolute -inset-[11px] w-[90px] h-[90px] max-w-none object-contain z-20 drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
              />
              <div class="avatar-ring">
                <StudioAvatar :src="auth.user?.avatarUrl" :size="62" rounded-class="rounded-full" />
              </div>
              <span
                class="absolute -bottom-0.5 -right-0.5 z-30 w-6 h-6 rounded-full bg-white/95 border border-brand/20 shadow-[0_2px_8px_rgba(173,116,133,0.18)] flex items-center justify-center text-brand-deep"
              >
                <Camera class="w-3 h-3" />
              </span>
            </div>

            <!-- Nickname + Playful Quote -->
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-[20px] font-semibold text-ink tracking-tight truncate">
                  {{ auth.user?.studioName || '嘻嘻化妆室' }}
                </h2>
                <span
                  class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#F0DFE5] text-[11px] font-medium text-[#A46B7D]"
                >
                  <Pencil class="w-2.5 h-2.5" />
                  <span>装扮</span>
                </span>
              </div>
              <p class="text-[12.5px] text-[#7D636D] leading-[1.45] mt-1.5 line-clamp-2">
                {{ auth.user?.bio || '每一笔粉黛，都是双向奔赴的浪漫 ✨' }}
              </p>
            </div>
          </div>

          <!-- Whisper Greeting Strip -->
          <div class="mt-4 pt-3 border-t border-[#F1E1E7]/75 flex items-center justify-between gap-2 text-[11px]">
            <span class="inline-flex items-center gap-1.5 text-[#9B7380] font-medium min-w-0">
              <Sparkles class="w-3 h-3 text-[#C98A9D] shrink-0" />
              <span class="truncate">{{ timeGreeting }}</span>
            </span>
            <span
              class="shrink-0 whitespace-nowrap"
              :class="ui.isCny ? 'px-2 py-0.5 rounded-full bg-[#FFF7E8]/90 text-[#A84A38] border border-[#EAB552]/50 font-medium' : 'text-[#B69BA4]'"
            >
              轻点自定义名片
            </span>
          </div>
        </div>
      </section>

      <!-- Group 1: Bespoke Beauty Tools (Unified Theme Squircles) -->
      <section class="card-soft p-2.5 stagger-item relative overflow-hidden" style="--stagger: 1">
        <template v-if="ui.isChristmas">
          <img
            src="/themes/christmas/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <template v-else-if="ui.isSakura">
          <img
            src="/themes/sakura/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-68"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(96deg, rgba(255,251,253,0.92) 0%, rgba(255,251,253,0.74) 58%, rgba(255,251,253,0.12) 100%);"
          />
        </template>
        <template v-else-if="ui.isStarlight">
          <img
            src="/themes/starlight/card-soft-scene.jpg?v=2"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
          />
        </template>
        <template v-else-if="ui.isCny">
          <img
            src="/themes/cny/plum-blossom-corner.png"
            alt=""
            class="pointer-events-none absolute -top-1 -right-1 w-[74px] opacity-50"
          />
          <img
            src="/themes/cny/cloud-corner.png"
            alt=""
            class="pointer-events-none absolute -bottom-2 -left-2 w-[82px] opacity-40"
          />
        </template>
        <div class="relative z-10">
        <div class="px-3 pt-1.5 pb-1 text-[11px] font-semibold text-ink-muted tracking-wider">美妆百宝箱</div>

        <!-- Theme Switcher Entry (Backend-persisted across devices!) -->
        <button type="button" class="menu-row" @click="showThemeSheet = true">
          <div class="flex items-center gap-3 min-w-0">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Palette class="w-[18px] h-[18px]" />
            </span>
            <div class="text-left min-w-0">
              <div class="font-medium text-ink flex items-center gap-1.5">
                <span>主题皮肤</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-soft text-brand-deep">
                  {{ ui.themeConfig.badge }}
                </span>
              </div>
              <div class="text-[11px] text-ink-muted truncate">12 套精选高定配色与四季典藏 · 云端同步</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted shrink-0" />
        </button>

        <button type="button" class="menu-row" @click="router.push('/profile/packages')">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconLipstick :size="19" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">报价套餐</div>
              <div class="text-[11px] text-ink-muted">管理套餐并生成报价海报</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="openClients">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconVanityMirror :size="19" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">客户档案</div>
              <div class="text-[11px] text-ink-muted">肤质禁忌与历史订单</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="openChecklistTpl">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconCosmeticCase :size="19" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">化妆箱清单</div>
              <div class="text-[11px] text-ink-muted">出门前逐项清点防遗漏</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="openNoticeTpl">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconLoveNote :size="19" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">妆前贴士</div>
              <div class="text-[11px] text-ink-muted">自动附于预约确认函与新娘追踪页</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="showScriptsModal = true">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <MessageCircleHeart class="w-[18px] h-[18px]" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">微信快捷话术库</div>
              <div class="text-[11px] text-ink-muted">询价 / 试妆 / 锁档 / 催尾款一键套用复制</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="showAchievementsModal = true">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Award class="w-[18px] h-[18px]" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink flex items-center gap-1.5">
                <span>高定荣誉徽章墙</span>
                <span class="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-brand-soft text-brand-deep">3D 赏鉴</span>
              </div>
              <div class="text-[11px] text-ink-muted">点亮 6 枚珠宝级纪念章 · 见证接单高光</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="showBeforeAfterModal = true">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Sparkles class="w-[18px] h-[18px]" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">妆前 / 完妆滑动对比卡</div>
              <div class="text-[11px] text-ink-muted">左右拉帘对比 · 一键生成小红书晒单海报</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>
        </div>
      </section>

      <!-- Group 2: Share & Apple Calendar Sync -->
      <section class="card-soft p-2.5 stagger-item relative overflow-hidden" style="--stagger: 2">
        <template v-if="ui.isChristmas">
          <img
            src="/themes/christmas/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <template v-else-if="ui.isSakura">
          <img
            src="/themes/sakura/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-68"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(96deg, rgba(255,251,253,0.92) 0%, rgba(255,251,253,0.74) 58%, rgba(255,251,253,0.12) 100%);"
          />
        </template>
        <template v-else-if="ui.isStarlight">
          <img
            src="/themes/starlight/card-soft-scene.jpg?v=2"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
          />
        </template>
        <template v-else-if="ui.isCny">
          <img
            src="/themes/cny/card-almanac.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-85"
          />
        </template>
        <div class="relative z-10">
        <div class="px-3 pt-1.5 pb-1 text-[11px] font-semibold text-ink-muted tracking-wider">分享与同步</div>
        <button type="button" class="menu-row" @click="previewPublicSchedule">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconPosterCard :size="19" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">公开档期页</div>
              <div class="text-[11px] text-ink-muted">预览并复制可约档期链接</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <div class="menu-row cursor-default active:bg-transparent">
          <div class="flex items-center gap-3 min-w-0 pr-2">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconSilkLink :size="18" />
            </span>
            <div class="text-left min-w-0">
              <div class="font-medium text-ink">公开页在线预约意向</div>
              <div class="text-[11px] text-ink-muted truncate">允许客户在可约日期提交试妆/跟妆咨询</div>
            </div>
          </div>
          <van-switch
            :model-value="Boolean(auth.user?.allowBookingInquiry)"
            size="20px"
            :active-color="ui.themeConfig.switchActiveColor"
            @update:model-value="toggleBookingInquiry"
          />
        </div>

        <button type="button" class="menu-row" @click="copyIcsLink">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <IconCalendarSync :size="19" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">苹果日历订阅</div>
              <div class="text-[11px] text-ink-muted">同步至系统日历实时提醒</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" @click="openShortcutSheet">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Zap class="w-[18px] h-[18px]" />
            </span>
            <div class="text-left">
              <div class="font-medium text-ink">iPhone 快捷指令记账</div>
              <div class="text-[11px] text-ink-muted">微信/支付宝付完轻点背面自动记开支</div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>

        <button type="button" class="menu-row" :disabled="syncingOffline" @click="syncOfflinePackNow">
          <div class="flex items-center gap-3 min-w-0">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Loader2 v-if="syncingOffline" class="w-[18px] h-[18px] animate-spin" />
              <WifiOff v-else class="w-[18px] h-[18px]" />
            </span>
            <div class="text-left min-w-0">
              <div class="font-medium text-ink flex items-center gap-1.5">
                <span>离线行程缓存包</span>
                <span
                  v-if="offlineState.cachedCount > 0"
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-status-locked-bg text-status-locked-text shrink-0 whitespace-nowrap"
                >
                  已就绪
                </span>
              </div>
              <div class="text-[11px] text-ink-muted truncate">
                {{
                  syncingOffline
                    ? '正在缓存近两月档期、订单详情与客户档案...'
                    : offlineState.lastSyncAt
                      ? `上次同步 ${formatLastSyncTime()} · 酒店地库断网也能查行程`
                      : '一键缓存近两月行程，断网也能查地址打电话'
                }}
              </div>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted shrink-0" />
        </button>
        </div>
      </section>

      <!-- Group 3: Account & Security (Unified Pale Blush Squircles matching above groups) -->
      <section class="card-soft p-2.5 stagger-item relative overflow-hidden" style="--stagger: 3">
        <template v-if="ui.isChristmas">
          <img
            src="/themes/christmas/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <template v-else-if="ui.isSakura">
          <img
            src="/themes/sakura/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-68"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(96deg, rgba(255,251,253,0.92) 0%, rgba(255,251,253,0.74) 58%, rgba(255,251,253,0.12) 100%);"
          />
        </template>
        <template v-else-if="ui.isStarlight">
          <img
            src="/themes/starlight/card-soft-scene.jpg?v=2"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
          />
        </template>
        <template v-else-if="ui.isCny">
          <img
            src="/themes/cny/plum-blossom-corner.png"
            alt=""
            class="pointer-events-none absolute -top-1 -right-1 w-[68px] opacity-45"
          />
          <img
            src="/themes/cny/cloud-corner.png"
            alt=""
            class="pointer-events-none absolute -bottom-2 -right-2 w-[86px] opacity-40 -scale-x-100"
          />
        </template>
        <div class="relative z-10">
        <div class="px-3 pt-1.5 pb-1 text-[11px] font-semibold text-ink-muted tracking-wider">账号与安全</div>
        <button type="button" class="menu-row" @click="openPasswordSheet">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <KeyRound class="w-[18px] h-[18px]" />
            </span>
            <span class="font-medium text-ink">修改密码</span>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>
        <button type="button" class="menu-row" @click="openSessions">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Smartphone class="w-[18px] h-[18px]" />
            </span>
            <span class="font-medium text-ink">登录设备</span>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>
        <button type="button" class="menu-row" @click="openRecycleBin">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Trash2 class="w-[18px] h-[18px]" />
            </span>
            <span class="font-medium text-ink">回收站</span>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>
        <button type="button" class="menu-row" @click="downloadIosAppProfile">
          <div class="flex items-center gap-3">
            <span class="icon-squircle bg-brand-soft text-brand-deep">
              <Download class="w-[18px] h-[18px]" />
            </span>
            <span class="font-medium text-ink">下载 APP</span>
          </div>
          <ChevronRight class="w-4 h-4 text-ink-muted" />
        </button>
        </div>
      </section>

      <!-- Bottom Logout Button -->
      <div class="pt-1 pb-2 stagger-item" style="--stagger: 4">
        <button
          type="button"
          class="btn-unified btn-glass w-full !text-status-danger-text"
          @click="handleLogout"
        >
          退出当前账号
        </button>
      </div>
      </template>
    </div>

    <!-- Sheet: Custom Profile Card Editor (Borderless pure-white card + color blocks) -->
    <van-popup
      v-model:show="showProfileEditor"
      position="bottom"
      teleport="body"
      round
      :style="{ maxHeight: 'calc(var(--app-height, 100vh) * 0.88)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="max-height: calc(var(--app-height, 100vh) * 0.88)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-4 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">装扮我的工作室名片</h3>
            <p class="text-[11px] text-ink-muted mt-0.5">自定义专属头像、昵称与俏皮小签名</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showProfileEditor = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-2">
          <!-- Avatar Preview + Upload + Presets -->
          <div class="bg-white rounded-2xl p-4 space-y-3.5">
            <div class="flex items-center gap-4">
              <div class="avatar-ring shrink-0">
                <StudioAvatar :src="profileForm.avatarUrl" :size="64" rounded-class="rounded-full" />
              </div>
              <div class="flex-1 min-w-0 space-y-2">
                <div class="text-[13px] font-semibold text-ink">专属头像</div>
                <div class="flex items-center gap-2">
                  <label
                    class="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full bg-[#FAF0F3] text-[12px] font-medium text-[#A46B7D] cursor-pointer pressable"
                  >
                    <Camera class="w-3.5 h-3.5" />
                    <span>{{ uploadingAvatar ? '上传中...' : '从相册上传' }}</span>
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      :disabled="uploadingAvatar"
                      @change="onAvatarFileChange"
                    />
                  </label>
                  <button
                    v-if="profileForm.avatarUrl && profileForm.avatarUrl !== 'preset:ribbon'"
                    type="button"
                    class="px-3 h-8 rounded-full bg-[#FAF4F6] text-[11.5px] text-ink-muted"
                    @click="profileForm.avatarUrl = 'preset:ribbon'"
                  >
                    恢复默认
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div class="text-[11px] text-ink-muted mb-2">或挑选一枚软萌插画头像</div>
              <div class="grid grid-cols-4 gap-2.5">
                <button
                  v-for="preset in avatarPresets"
                  :key="preset.id"
                  type="button"
                  class="flex flex-col items-center gap-1.5 p-2 rounded-2xl transition-all pressable"
                  :class="
                    (profileForm.avatarUrl || 'preset:ribbon') === preset.id
                      ? 'bg-[#F8E7EE]'
                      : 'bg-[#FAF5F7]'
                  "
                  @click="profileForm.avatarUrl = preset.id"
                >
                  <StudioAvatar :src="preset.id" :size="42" rounded-class="rounded-full" />
                  <span class="text-[10.5px] text-ink-secondary font-medium">{{ preset.label }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Nickname & Optional Contact Phone -->
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[12px] font-medium text-ink-secondary mb-1.5">工作室 / 化妆师昵称</label>
              <input
                v-model.trim="profileForm.studioName"
                type="text"
                maxlength="30"
                placeholder="例如：嘻嘻化妆室"
                class="w-full input-silk px-3.5 h-[42px]"
              />
            </div>
            <div>
              <label class="block text-[12px] font-medium text-ink-secondary mb-1.5">预约电话（选填）</label>
              <input
                v-model.trim="profileForm.phone"
                type="tel"
                maxlength="20"
                placeholder="印于海报与确认函"
                class="w-full input-silk px-3.5 h-[42px] tabular-nums"
              />
            </div>
          </div>

          <!-- Playful Quote / Bio -->
          <div>
            <label class="block text-[12px] font-medium text-ink-secondary mb-1.5">俏皮个性签名</label>
            <input
              v-model.trim="profileForm.bio"
              type="text"
              maxlength="60"
              placeholder="写一句属于你的可爱宣言吧~"
              class="w-full input-silk px-3.5 h-[42px]"
            />
            <div class="mt-2.5">
              <div class="text-[11px] text-ink-muted mb-1.5">灵感一句（点选即用）</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="quote in playfulQuotes"
                  :key="quote"
                  type="button"
                  class="px-2.5 py-1.5 rounded-xl text-[11px] text-left transition-colors pressable"
                  :class="
                    profileForm.bio === quote
                      ? 'bg-brand text-white font-medium'
                      : 'bg-[#FAF2F5] text-[#7D636D]'
                  "
                  @click="profileForm.bio = quote"
                >
                  {{ quote }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="btn-unified w-full btn-rose text-white mt-3 shrink-0"
          :disabled="savingProfile"
          @click="saveProfileCard"
        >
          {{ savingProfile ? '保存中...' : '保存名片装扮' }}
        </button>
      </div>
    </van-popup>

    <!-- Sheet: Redesigned Bride Client Archive (Clean Search + Swipe-Left Edit/Delete + Balance Badge Top-Right) -->
    <van-popup
      v-model:show="showClientsSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ minHeight: 'calc(var(--app-height, 100vh) * 0.66)', maxHeight: 'calc(var(--app-height, 100vh) * 0.88)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="min-height: calc(var(--app-height, 100vh) * 0.66); max-height: calc(var(--app-height, 100vh) * 0.88)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3.5 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">新娘客户档案 ({{ filteredClients.length }})</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">左滑卡片可编辑或删除 · 清空回收站自动同步</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showClientsSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Crisp Search & Filter Bar -->
        <div v-if="clients.length > 0 || clientSearch" class="space-y-2.5 mb-3.5 shrink-0">
          <div class="relative">
            <Search class="w-[15px] h-[15px] text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model.trim="clientSearch"
              type="search"
              placeholder="搜索姓名、电话、微信号或肤质..."
              class="w-full input-search-pill pl-9 pr-9 h-[38px]"
            />
            <button
              v-if="clientSearch"
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center"
              @click="clientSearch = ''"
            >
              <X class="w-3 h-3" />
            </button>
          </div>
          <div class="flex gap-2 overflow-x-auto no-scrollbar">
            <button
              v-for="tab in clientFilterTabs"
              :key="tab.value"
              type="button"
              class="shrink-0 px-3.5 h-7 rounded-full text-[12px] font-medium transition-colors"
              :class="clientFilter === tab.value ? 'bg-brand text-white' : 'bg-white text-ink-secondary'"
              @click="clientFilter = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto no-scrollbar relative">
          <Transition name="skeleton-dissolve">
            <div v-if="loadingClients" class="absolute inset-0 z-10 bg-canvas space-y-3 pointer-events-none">
              <div v-for="i in 3" :key="i" class="skeleton-box h-[138px] w-full rounded-[20px]" />
            </div>
          </Transition>

          <div v-if="filteredClients.length > 0" class="space-y-3 pb-2">
            <van-swipe-cell
              v-for="c in filteredClients"
              :key="c.id"
              class="rounded-[20px] overflow-hidden"
            >
              <article class="bg-white rounded-[20px] p-4 space-y-3">
                <!-- Minimalist Header: Avatar + Name/Contact + Clean Balance Text (Tap name to open full Bride Archive) -->
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      class="w-10 h-10 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center text-[15px] font-semibold shrink-0 pressable"
                      @click="openClientFullDetail(c.id)"
                    >
                      {{ c.name.slice(0, 1) }}
                    </button>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          class="text-[15.5px] font-semibold text-ink truncate hover:text-brand-deep transition-colors"
                          @click="openClientFullDetail(c.id)"
                        >
                          {{ c.name }}
                        </button>
                        <span v-if="c.source" class="text-[11px] text-ink-muted shrink-0">
                          · {{ c.source }}
                        </span>
                        <button
                          type="button"
                          class="text-[11px] text-brand-deep font-medium shrink-0 ml-auto"
                          @click="openClientFullDetail(c.id)"
                        >
                          档案 ›
                        </button>
                      </div>

                      <div v-if="c.phone || c.wechat" class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-[11.5px] text-ink-muted tabular-nums">
                        <a
                          v-if="safeTelHref(c.phone)"
                          :href="safeTelHref(c.phone)"
                          class="inline-flex items-center gap-1 active:opacity-70"
                        >
                          <Phone class="w-3 h-3 text-[#C28D9D] shrink-0" />
                          <span>{{ c.phone }}</span>
                        </a>
                        <button
                          v-if="c.wechat"
                          type="button"
                          class="inline-flex items-center gap-1 active:opacity-70"
                          @click="copyText(c.wechat, '已复制微信号')"
                        >
                          <Copy class="w-3 h-3 text-[#C28D9D] shrink-0" />
                          <span class="truncate max-w-[120px]">{{ c.wechat }}</span>
                        </button>
                      </div>
                      <div v-else class="text-[11.5px] text-ink-muted mt-0.5">
                        左滑补充联系方式与肤质备注
                      </div>
                    </div>
                  </div>

                  <div class="shrink-0 text-right tabular-nums">
                    <div
                      v-if="(c.pendingBalance || 0) > 0"
                      class="text-[13px] font-semibold text-status-danger-text leading-tight"
                    >
                      待收 {{ ui.formatMoney(c.pendingBalance || 0) }}
                    </div>
                    <div v-else class="text-[12px] font-medium text-[#9B7280] leading-tight">
                      已结清
                    </div>
                    <div class="text-[11px] text-ink-muted mt-1">
                      {{ c.orderCount || 0 }}单 · {{ ui.formatMoney(c.totalSpent || 0) }}
                    </div>
                  </div>
                </div>

                <!-- Minimalist Beauty Profile (Hairline only, zero heavy color boxes) -->
                <div
                  v-if="c.skinType || c.allergyNote || c.hairNote"
                  class="pt-2.5 border-t border-[#F4ECEF] text-[12px] text-ink-secondary space-y-1"
                >
                  <div v-if="c.skinType || c.hairNote" class="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                    <span v-if="c.skinType"><span class="text-ink-muted">肤质：</span>{{ c.skinType }}</span>
                    <span v-if="c.hairNote"><span class="text-ink-muted">发质：</span>{{ c.hairNote }}</span>
                  </div>
                  <div v-if="c.allergyNote" class="text-status-danger-text text-[11.5px] leading-relaxed">
                    禁忌 / 过敏：{{ c.allergyNote }}
                  </div>
                </div>

                <!-- Minimalist Recent Orders List (Clean hairline, no nested gray/pink block) -->
                <div
                  v-if="c.orders && c.orders.length > 0"
                  class="pt-2.5 border-t border-[#F4ECEF]"
                >
                  <div class="flex items-center justify-between text-[11px] text-ink-muted mb-1">
                    <span>近期行程</span>
                    <button
                      v-if="c.orders.length > 1"
                      type="button"
                      class="text-[#AD7485] font-medium"
                      @click="toggleClientExpand(c.id)"
                    >
                      {{ expandedClientIds.has(c.id) ? '收起' : `全部 ${c.orders.length} 单` }}
                    </button>
                  </div>
                  <div class="divide-y divide-[#F6EEF1]">
                    <button
                      v-for="o in (expandedClientIds.has(c.id) ? c.orders : c.orders.slice(0, 1))"
                      :key="o.id"
                      type="button"
                      class="w-full text-left py-1.5 flex items-center justify-between gap-2.5 active:opacity-70 transition-opacity"
                      @click="jumpToOrder(o.id)"
                    >
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5">
                          <span class="text-[13px] font-medium text-ink truncate">{{ o.serviceType }}</span>
                          <span class="text-[11px] text-ink-muted shrink-0">
                            · {{ statusMeta(o.status, o.balanceDue).label }}
                          </span>
                        </div>
                        <div class="text-[11px] text-ink-muted mt-0.5 tabular-nums truncate">
                          {{ o.serviceDate }} {{ o.startTime }}-{{ o.endTime }}{{ o.location ? ` · ${o.location}` : '' }}
                        </div>
                      </div>
                      <div class="flex items-center gap-1 shrink-0 tabular-nums">
                        <span class="text-[13px] font-semibold text-ink">{{ ui.formatMoney(o.totalAmount) }}</span>
                        <ChevronRight class="w-3.5 h-3.5 text-ink-muted" />
                      </div>
                    </button>
                  </div>
                </div>
              </article>

              <template #right>
                <div class="flex h-full pl-2 gap-1.5">
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#5B9BD5] text-[13px] font-medium"
                    @click.stop="openEditClient(c)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#E5484D] text-[13px] font-semibold"
                    @click.stop="deleteClientArchive(c)"
                  >
                    删除
                  </button>
                </div>
              </template>
            </van-swipe-cell>
          </div>

          <div v-else-if="!loadingClients" class="h-full flex items-center justify-center py-6">
            <CuteEmptyState
              variant="clients"
              :title="clientSearch || clientFilter !== 'ALL' ? '未找到匹配的新娘档案' : '还没有新娘客户档案'"
              :description="clientSearch || clientFilter !== 'ALL' ? '换个关键词或筛选条件试试吧' : '完成第一笔排单后，将自动沉淀客户的肤质与历史记录'"
            />
          </div>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: Edit Client Beauty Profile -->
    <van-popup v-model:show="showEditClientSheet" position="bottom" teleport="body" round :style="{ maxHeight: 'calc(var(--app-height, 100vh) * 0.84)' }">
      <div class="p-5 pb-safe-sheet flex flex-col" style="max-height: calc(var(--app-height, 100vh) * 0.84)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-4 shrink-0">
          <h3 class="text-[17px] font-semibold text-ink">编辑新娘肤质档案</h3>
          <button type="button" class="icon-btn-white" @click="showEditClientSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <div class="flex-1 overflow-y-auto no-scrollbar space-y-3 pb-2">
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">客户姓名</label>
              <input v-model.trim="editClientForm.name" type="text" class="w-full input-silk px-3 h-[40px]" />
            </div>
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">客源渠道</label>
              <input v-model.trim="editClientForm.source" type="text" placeholder="小红书 / 朋友介绍" class="w-full input-silk px-3 h-[40px]" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">手机号</label>
              <input v-model.trim="editClientForm.phone" type="tel" class="w-full input-silk px-3 h-[40px]" />
            </div>
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">微信号</label>
              <input v-model.trim="editClientForm.wechat" type="text" class="w-full input-silk px-3 h-[40px]" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">肤质特征</label>
              <input v-model.trim="editClientForm.skinType" type="text" placeholder="例如：干敏肌、混油" class="w-full input-silk px-3 h-[40px]" />
            </div>
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">发质 / 发量</label>
              <input v-model.trim="editClientForm.hairNote" type="text" placeholder="例如：细软塌、齐腰长发" class="w-full input-silk px-3 h-[40px]" />
            </div>
          </div>
          <div>
            <label class="block text-[11.5px] text-ink-secondary mb-1">过敏史 / 妆造禁忌</label>
            <textarea
              v-model.trim="editClientForm.allergyNote"
              rows="2"
              placeholder="例如：酒精过敏、不喜欢厚重假睫毛"
              class="w-full input-silk p-3"
            />
          </div>
        </div>
        <button
          type="button"
          class="btn-unified w-full btn-rose text-white mt-3 shrink-0"
          :disabled="savingClient"
          @click="saveClientEdit"
        >
          {{ savingClient ? '保存中...' : '保存客户档案' }}
        </button>
      </div>
    </van-popup>

    <!-- Sheet: Card-Style Checklist Template with Swipe-Left Edit & Delete + Inline Add -->
    <van-popup
      v-model:show="showChecklistSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ minHeight: 'calc(var(--app-height, 100vh) * 0.58)', maxHeight: 'calc(var(--app-height, 100vh) * 0.86)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="min-height: calc(var(--app-height, 100vh) * 0.58); max-height: calc(var(--app-height, 100vh) * 0.86)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">化妆箱默认清点清单 ({{ checklistItems.length }})</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">每次新建订单自动生成 · 左滑卡片可编辑或删除</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showChecklistSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Inline Add New Checklist Card Bar -->
        <div class="flex items-center gap-2 mb-3.5 shrink-0">
          <input
            v-model.trim="newChecklistItem"
            type="text"
            placeholder="新增出门必带物品，如：定妆喷雾、头纱..."
            class="flex-1 input-silk !bg-white px-3.5 h-[40px]"
            @keyup.enter="addChecklistItem"
          />
          <button
            type="button"
            class="btn-unified btn-rose text-white !h-[40px] px-4 shrink-0 text-[13px]"
            @click="addChecklistItem"
          >
            添加
          </button>
        </div>

        <!-- Card List with Swipe-Left Edit & Delete -->
        <div class="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pb-1">
          <template v-if="checklistItems.length > 0">
            <van-swipe-cell
              v-for="(item, idx) in checklistItems"
              :key="`chk-${idx}-${item}`"
              class="rounded-[18px] overflow-hidden"
            >
              <div class="bg-white rounded-[18px] px-4 py-3.5 flex items-center gap-3">
                <span class="w-6 h-6 rounded-full bg-[#FAF0F3] text-[#AD7485] text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                  {{ idx + 1 }}
                </span>

                <template v-if="editingChecklistIdx === idx">
                  <input
                    v-model.trim="editingChecklistText"
                    type="text"
                    class="flex-1 input-silk px-3 h-[34px] text-[13.5px]"
                    @keyup.enter="confirmEditChecklistItem(idx)"
                  />
                  <button
                    type="button"
                    class="px-2.5 h-[30px] rounded-full bg-brand text-white text-[11.5px] font-medium shrink-0"
                    @click="confirmEditChecklistItem(idx)"
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    class="px-2 h-[30px] rounded-full bg-[#FAF2F5] text-ink-muted text-[11.5px] shrink-0"
                    @click="editingChecklistIdx = null"
                  >
                    取消
                  </button>
                </template>
                <span v-else class="flex-1 text-[14px] font-medium text-ink leading-snug">
                  {{ item }}
                </span>
              </div>

              <template #right>
                <div class="flex h-full pl-2 gap-1.5">
                  <button
                    type="button"
                    class="h-full px-4 rounded-[16px] bg-white text-[#5B9BD5] text-[13px] font-medium"
                    @click.stop="startEditChecklistItem(idx)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[16px] bg-white text-[#E5484D] text-[13px] font-semibold"
                    @click.stop="removeChecklistItem(idx)"
                  >
                    删除
                  </button>
                </div>
              </template>
            </van-swipe-cell>
          </template>
          <div v-else class="h-full flex items-center justify-center py-6">
            <CuteEmptyState
              variant="packages"
              title="清点清单还是空的"
              description="在上方输入并添加出门必带美妆用品，左滑即可编辑或删除"
              compact
            />
          </div>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: Card-Style Bride Prep Tips Template with Swipe-Left Edit & Delete + Inline Add -->
    <van-popup
      v-model:show="showNoticeSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ minHeight: 'calc(var(--app-height, 100vh) * 0.58)', maxHeight: 'calc(var(--app-height, 100vh) * 0.86)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="min-height: calc(var(--app-height, 100vh) * 0.58); max-height: calc(var(--app-height, 100vh) * 0.86)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">新娘妆前准备贴士模板 ({{ noticeItems.length }})</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">自动印在《新娘档期锁定确认函》底部 · 左滑可编辑或删除</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showNoticeSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Inline Add New Prep Tip Card Bar -->
        <div class="flex items-center gap-2 mb-3.5 shrink-0">
          <input
            v-model.trim="newNoticeItem"
            type="text"
            placeholder="新增一条妆前提醒，如：提前一晚敷补水面膜..."
            class="flex-1 input-silk !bg-white px-3.5 h-[40px]"
            @keyup.enter="addNoticeItem"
          />
          <button
            type="button"
            class="btn-unified btn-rose text-white !h-[40px] px-4 shrink-0 text-[13px]"
            @click="addNoticeItem"
          >
            添加
          </button>
        </div>

        <!-- Card List with Swipe-Left Edit & Delete -->
        <div class="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pb-1">
          <template v-if="noticeItems.length > 0">
            <van-swipe-cell
              v-for="(tip, idx) in noticeItems"
              :key="`tip-${idx}-${tip}`"
              class="rounded-[18px] overflow-hidden"
            >
              <div class="bg-white rounded-[18px] px-4 py-3.5 flex items-start gap-3">
                <span class="w-6 h-6 mt-0.5 rounded-full bg-[#FAF0F3] text-[#AD7485] text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                  {{ idx + 1 }}
                </span>

                <template v-if="editingNoticeIdx === idx">
                  <div class="flex-1 space-y-2">
                    <textarea
                      v-model.trim="editingNoticeText"
                      rows="2"
                      class="w-full input-silk px-3 py-2 text-[13.5px] leading-snug"
                    />
                    <div class="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        class="px-3 h-[28px] rounded-full bg-[#FAF2F5] text-ink-muted text-[11.5px]"
                        @click="editingNoticeIdx = null"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        class="px-3 h-[28px] rounded-full bg-brand text-white text-[11.5px] font-medium"
                        @click="confirmEditNoticeItem(idx)"
                      >
                        保存
                      </button>
                    </div>
                  </div>
                </template>
                <span v-else class="flex-1 text-[13.5px] font-medium text-ink leading-relaxed">
                  {{ tip }}
                </span>
              </div>

              <template #right>
                <div class="flex h-full pl-2 gap-1.5">
                  <button
                    type="button"
                    class="h-full px-4 rounded-[16px] bg-white text-[#5B9BD5] text-[13px] font-medium"
                    @click.stop="startEditNoticeItem(idx)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[16px] bg-white text-[#E5484D] text-[13px] font-semibold"
                    @click.stop="removeNoticeItem(idx)"
                  >
                    删除
                  </button>
                </div>
              </template>
            </van-swipe-cell>
          </template>
          <div v-else class="h-full flex items-center justify-center py-6">
            <CuteEmptyState
              variant="packages"
              title="妆前贴士还是空的"
              description="在上方输入并添加给新娘的妆前小贴士，左滑即可编辑或删除"
              compact
            />
          </div>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: Multi-device Sessions -->
    <van-popup
      v-model:show="showSessionsSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ minHeight: 'calc(var(--app-height, 100vh) * 0.50)', maxHeight: 'calc(var(--app-height, 100vh) * 0.80)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="min-height: calc(var(--app-height, 100vh) * 0.50); max-height: calc(var(--app-height, 100vh) * 0.80)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-1 shrink-0">
          <h3 class="text-[17px] font-semibold text-ink">多端在线设备管理</h3>
          <button type="button" class="icon-btn-white" @click="showSessionsSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <p class="text-[12px] text-ink-muted mb-3 shrink-0">移除后该设备将自动退出并需重新登录</p>
        <div class="flex-1 overflow-y-auto no-scrollbar relative">
          <Transition name="skeleton-dissolve">
            <div v-if="loadingSessions" class="absolute inset-0 z-10 bg-canvas space-y-2.5 pointer-events-none">
              <div v-for="i in 2" :key="i" class="skeleton-box h-[66px] w-full rounded-2xl" />
            </div>
          </Transition>
          <div v-if="sessions.length > 0" class="space-y-2.5">
            <div v-for="s in sessions" :key="s.id" class="bg-white rounded-2xl p-3.5 flex items-center justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="text-[14px] font-medium text-ink flex items-center gap-1.5 flex-wrap">
                  <span>{{ s.deviceLabel || s.deviceInfo }}</span>
                  <span v-if="s.isCurrent" class="px-2 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[10px] font-semibold">
                    本机在线
                  </span>
                </div>
                <div v-if="s.deviceLabel" class="text-[11px] text-ink-secondary mt-0.5">{{ s.deviceInfo }}</div>
                <div class="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                  {{ s.ipLocation ? `${s.ipLocation} · ` : '' }}IP: {{ s.ip }} · {{ dayjs(s.lastActiveAt).format('MM-DD HH:mm') }}
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  class="px-2.5 h-7 rounded-full bg-brand-soft/70 text-brand-deep text-[11px] font-medium pressable"
                  @click="renameSession(s)"
                >
                  备注
                </button>
                <button
                  v-if="!s.isCurrent"
                  type="button"
                  class="icon-btn-white text-status-danger-text"
                  aria-label="移除设备"
                  @click="kickSession(s.id)"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
          <div v-else-if="!loadingSessions" class="h-full flex items-center justify-center py-6">
            <CuteEmptyState variant="sessions" title="暂无在线设备记录" compact />
          </div>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: Recycle Bin (Orders + Reminders Tabs, Pure-White Cards with Restore / Edit / Permanent Delete) -->
    <van-popup
      v-model:show="showRecycleSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ minHeight: 'calc(var(--app-height, 100vh) * 0.58)', maxHeight: 'calc(var(--app-height, 100vh) * 0.84)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="min-height: calc(var(--app-height, 100vh) * 0.58); max-height: calc(var(--app-height, 100vh) * 0.84)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">回收站</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">保留 30 天</p>
          </div>
          <div class="flex items-center gap-2">
            <button
              v-if="recycleTab === 'orders' ? deletedOrders.length > 0 : deletedReminders.length > 0"
              type="button"
              class="px-3 h-8 rounded-full bg-status-danger-bg text-status-danger-text text-[12px] font-medium pressable"
              @click="emptyRecycleBin"
            >
              清空{{ recycleTab === 'orders' ? '订单' : '提醒' }}
            </button>
            <button type="button" class="icon-btn-white" @click="showRecycleSheet = false">
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Orders | Reminders Tab Switcher -->
        <div class="inline-flex self-start bg-white p-0.5 rounded-full text-[12px] font-medium mb-3.5 shrink-0">
          <button
            type="button"
            class="px-4 h-[30px] rounded-full transition-colors tabular-nums"
            :class="recycleTab === 'orders' ? 'bg-brand text-white' : 'text-ink-secondary'"
            @click="recycleTab = 'orders'"
          >
            订单<template v-if="deletedOrders.length > 0"> ({{ deletedOrders.length }})</template>
          </button>
          <button
            type="button"
            class="px-4 h-[30px] rounded-full transition-colors tabular-nums"
            :class="recycleTab === 'reminders' ? 'bg-brand text-white' : 'text-ink-secondary'"
            @click="recycleTab = 'reminders'"
          >
            提醒<template v-if="deletedReminders.length > 0"> ({{ deletedReminders.length }})</template>
          </button>
        </div>

        <div class="flex-1 overflow-y-auto no-scrollbar">
          <div v-if="loadingRecycle" class="space-y-2.5">
            <div v-for="i in 3" :key="i" class="skeleton-box h-[68px] w-full rounded-2xl" />
          </div>

          <!-- Deleted Orders Tab -->
          <template v-else-if="recycleTab === 'orders'">
            <div v-if="deletedOrders.length > 0" class="space-y-2.5 pb-1">
              <van-swipe-cell
                v-for="o in deletedOrders"
                :key="o.id"
                class="rounded-2xl overflow-hidden"
              >
                <div class="bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="text-[14.5px] font-medium text-ink truncate">{{ o.clientName }} · {{ o.serviceType }}</div>
                    <div class="text-[11.5px] text-ink-muted mt-0.5 tabular-nums">{{ o.serviceDate }}</div>
                  </div>
                  <div class="text-[15px] font-semibold text-ink tabular-nums shrink-0">
                    {{ ui.formatMoney(o.totalAmount) }}
                  </div>
                </div>
                <template #right>
                  <div class="flex h-full pl-2 gap-1.5">
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#3E9B76] text-[12.5px] font-medium"
                      @click.stop="restoreOrder(o.id)"
                    >
                      恢复
                    </button>
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#5B9BD5] text-[12.5px] font-medium"
                      @click.stop="editDeletedOrder(o.id)"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#E5484D] text-[12.5px] font-semibold"
                      @click.stop="permanentDelete(o.id)"
                    >
                      删除
                    </button>
                  </div>
                </template>
              </van-swipe-cell>
            </div>
            <div v-else class="h-full flex items-center justify-center py-6">
              <CuteEmptyState
                variant="recycle"
                title="订单回收站干干净净"
                description="误删的行程会在这里保留 30 天，左滑即可恢复或编辑"
              />
            </div>
          </template>

          <!-- Deleted Reminders Tab -->
          <template v-else>
            <div v-if="deletedReminders.length > 0" class="space-y-2.5 pb-1">
              <van-swipe-cell
                v-for="r in deletedReminders"
                :key="r.id"
                class="rounded-2xl overflow-hidden"
              >
                <div class="bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="text-[14.5px] font-medium text-ink truncate">{{ r.title }}</div>
                    <div class="text-[11.5px] text-ink-muted mt-0.5 tabular-nums">
                      {{ r.calendarType === 'LUNAR' ? `农历 ${formatLunarMonthDay(r.lunarMonth, r.lunarDay)}` : r.solarDate }}
                    </div>
                  </div>
                  <div v-if="r.remindTime" class="text-[12.5px] font-medium text-[#B56D28] tabular-nums shrink-0">
                    {{ r.remindTime }}
                  </div>
                </div>
                <template #right>
                  <div class="flex h-full pl-2 gap-1.5">
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#3E9B76] text-[12.5px] font-medium"
                      @click.stop="restoreReminder(r.id)"
                    >
                      恢复
                    </button>
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#5B9BD5] text-[12.5px] font-medium"
                      @click.stop="editDeletedReminder(r)"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#E5484D] text-[12.5px] font-semibold"
                      @click.stop="permanentDeleteReminder(r.id)"
                    >
                      删除
                    </button>
                  </div>
                </template>
              </van-swipe-cell>
            </div>
            <div v-else class="h-full flex items-center justify-center py-6">
              <CuteEmptyState
                variant="recycle"
                title="提醒回收站干干净净"
                description="误删的日程提醒会在这里保留 30 天，左滑即可恢复或编辑"
              />
            </div>
          </template>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: iPhone Shortcut Expense Reporting -->
    <van-popup v-model:show="showShortcutSheet" position="bottom" teleport="body" round>
      <div class="p-5 pb-safe-sheet space-y-4 max-h-[85vh] overflow-y-auto no-scrollbar">
        <div class="sheet-grabber" />
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">iPhone 快捷指令记账</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">微信 / 支付宝付款后轻点手机背面自动识别入账</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showShortcutSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Endpoint URL -->
        <div class="rounded-2xl bg-[#FCF7F9] border border-[#F2E2E8] p-3.5 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[12px] font-semibold text-ink">1. 上报接口地址（POST）</span>
            <button
              type="button"
              class="text-[12px] font-medium text-brand-deep flex items-center gap-1"
              @click="copyText(shortcutApiUrl, '已复制上报接口地址')"
            >
              <Copy class="w-3.5 h-3.5" /> 复制
            </button>
          </div>
          <div class="text-[11.5px] text-ink-secondary font-mono break-all bg-white rounded-xl px-3 py-2 border border-[#F3E6EB]">
            {{ shortcutApiUrl }}
          </div>
        </div>

        <!-- Dedicated Shortcut Token -->
        <div class="rounded-2xl bg-[#FCF7F9] border border-[#F2E2E8] p-3.5 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[12px] font-semibold text-ink">2. 专属密钥（请求头 X-Shortcut-Token）</span>
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="text-[12px] font-medium text-brand-deep flex items-center gap-1"
                @click="copyShortcutToken"
              >
                <Copy class="w-3.5 h-3.5" /> 复制
              </button>
              <button
                type="button"
                class="text-[12px] text-ink-muted"
                :disabled="resettingShortcutToken"
                @click="resetShortcutToken"
              >
                {{ resettingShortcutToken ? '重置中...' : '重置' }}
              </button>
            </div>
          </div>
          <div class="text-[11.5px] text-ink-secondary font-mono break-all bg-white rounded-xl px-3 py-2 border border-[#F3E6EB]">
            {{ maskedShortcutToken }}
          </div>
        </div>

        <!-- 5-Step iOS Setup Guide -->
        <div class="rounded-2xl bg-white border border-[#F2E2E8] p-3.5 space-y-2 text-[12px] text-ink-secondary leading-relaxed">
          <div class="font-semibold text-ink text-[12.5px]">iPhone 快捷指令 5 步配置：</div>
          <div>① 打开 iPhone「快捷指令」→ 点右上角 <b>+</b> 新建，命名「晴记记账」</div>
          <div>② 添加动作：<b>截屏</b> → <b>从图像提取文本</b>（输入选「截屏」）</div>
          <div>③ 添加动作：<b>获取 URL 内容</b>，URL 填上方接口地址，方法选 <b>POST</b></div>
          <div>④ 展开「头部」添加键 <code class="px-1 py-0.5 bg-[#FAF0F3] rounded text-[#9A5B6E]">X-Shortcut-Token</code>（值粘贴上方密钥）；「请求体」选 JSON，添加文本字段 <code class="px-1 py-0.5 bg-[#FAF0F3] rounded text-[#9A5B6E]">rawText</code> = <b>图像中的文本</b>（也可加可选字段 <code class="px-1 py-0.5 bg-[#FAF0F3] rounded text-[#9A5B6E]">category</code>）</div>
          <div>⑤ 添加动作：<b>获取词典值</b>（键填 <code class="px-1 py-0.5 bg-[#FAF0F3] rounded text-[#9A5B6E]">message</code>）→ <b>显示通知</b>；最后到 iPhone「设置 → 辅助功能 → 触控 → 轻点背面 → 轻点两下」绑定此快捷指令即可！</div>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: Theme Skin Studio (10 Curated Themes · Backend-Persisted Multi-Device Sync) -->
    <van-popup
      v-model:show="showThemeSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ maxHeight: '88vh', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col max-h-[86vh]">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">晴记外观主题</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">12 套精选配色云端同步，跨设备自动焕新</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showThemeSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div
          v-if="ui.siteForceTheme"
          class="mb-3 px-3.5 py-2.5 rounded-2xl bg-brand-soft border border-brand/20 text-[12px] text-brand-deep shrink-0"
        >
          🎁 管理员当前开启了全站限定皮肤，切换选项已保存，活动结束后将自动恢复你的个人偏好。
        </div>

        <div class="overflow-y-auto no-scrollbar flex-1 space-y-4 pb-2">
          <!-- Section 1: Daily Curated Themes (Unified Full-Width Equal-Size Cards) -->
          <div>
            <div class="text-[11.5px] font-semibold text-ink-muted tracking-wider mb-2 px-0.5">高定日常主题（8 套）</div>
            <div class="space-y-2.5">
              <button
                v-for="item in dailyThemes"
                :key="item.id"
                type="button"
                class="relative w-full h-[108px] overflow-hidden rounded-[20px] px-4 py-3.5 text-left transition-all pressable border-2 flex flex-col justify-between"
                :style="{
                  background: item.cardBgPreview,
                  borderColor: ui.userTheme === item.id ? item.activeBorderColor : item.cardBorderPreview,
                  boxShadow: ui.userTheme === item.id ? item.activeShadow : 'none',
                }"
                @click="selectTheme(item.id, $event)"
              >
                <!-- Subtle Sculpted Right-Side Palette Halo -->
                <span
                  class="pointer-events-none absolute -right-8 -top-10 w-40 h-40 rounded-full"
                  :style="{
                    background: item.id === 'light'
                      ? 'radial-gradient(circle, rgba(212, 216, 228, 0.36) 0%, rgba(228, 231, 240, 0.14) 52%, transparent 72%)'
                      : `radial-gradient(circle, ${item.swatches[1]}55 0%, ${item.swatches[2]}1A 52%, transparent 72%)`,
                  }"
                />
                <span
                  class="pointer-events-none absolute right-2 -bottom-10 w-28 h-28 rounded-full"
                  :style="{
                    background: item.id === 'light'
                      ? 'radial-gradient(circle, rgba(226, 229, 238, 0.28) 0%, transparent 70%)'
                      : `radial-gradient(circle, ${item.swatches[2]}1A 0%, transparent 70%)`,
                  }"
                />

                <div class="relative z-10 flex items-center gap-2 pr-2">
                  <span class="text-[15px] font-semibold leading-none truncate" :style="{ color: item.cardTextColor }">
                    {{ item.emoji }} {{ item.name }}
                  </span>
                  <span
                    v-if="ui.userTheme === item.id"
                    class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold leading-none"
                    :style="{ background: item.cardPillBg, color: item.cardPillText }"
                  >
                    使用中
                  </span>
                  <span
                    v-else-if="item.id === 'light'"
                    class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-medium leading-none"
                    style="background: rgba(24, 24, 27, 0.06); color: #52525B;"
                  >
                    默认
                  </span>
                </div>

                <p class="relative z-10 text-[11px] leading-snug line-clamp-1 pr-2" :style="{ color: item.cardSubColor }">
                  {{ item.description }}
                </p>

                <div class="relative z-10 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5">
                    <span
                      v-for="(hex, idx) in item.swatches"
                      :key="item.id + '-' + idx"
                      class="w-3.5 h-3.5 rounded-full"
                      :style="{
                        background: hex,
                        border: item.isDarkSurface ? '1px solid rgba(255,255,255,0.22)' : '1px solid rgba(0,0,0,0.10)',
                      }"
                    />
                  </div>
                  <span
                    class="text-[9.5px] font-semibold tracking-wider px-2 py-0.5 rounded-md leading-none"
                    :style="{ background: item.cardMiniBg, color: item.cardMiniText, border: `1px solid ${item.cardMiniBorder}` }"
                  >
                    {{ item.code }}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <!-- Section 2: Seasonal & Festival Luxury Editions (4 Identical Equal-Size Artwork Cards) -->
          <div>
            <div class="text-[11.5px] font-semibold text-ink-muted tracking-wider mb-2 px-0.5">四季与节日限定典藏（含全套插画与特效）</div>
            <div class="space-y-2.5">
              <!-- Edition 1: 🌸 Spring Sakura Snowfall (春日樱吹雪) -->
              <button
                type="button"
                class="relative w-full h-[108px] overflow-hidden rounded-[20px] px-4 py-3.5 text-left transition-all pressable border-2 flex flex-col justify-between"
                :class="
                  ui.userTheme === 'sakura'
                    ? 'border-[#E06C88] shadow-[0_14px_28px_-10px_rgba(208,92,126,0.34)]'
                    : 'border-[#F4CEDB]'
                "
                style="background: #FDF2F6"
                @click="selectTheme('sakura', $event)"
              >
                <img
                  src="/themes/sakura/theme-banner.jpg"
                  alt=""
                  class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-100"
                />
                <div
                  class="pointer-events-none absolute inset-0"
                  style="background: linear-gradient(100deg, rgba(253, 242, 246, 0.88) 0%, rgba(253, 240, 245, 0.56) 46%, rgba(253, 240, 245, 0.02) 100%);"
                />
                <div class="relative z-10 flex items-center gap-2 pr-20">
                  <span class="text-[15px] font-semibold leading-none text-[#422430]">🌸 春日樱吹雪</span>
                  <span
                    v-if="ui.userTheme === 'sakura'"
                    class="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full bg-[#E06C88] text-white text-[10px] font-semibold leading-none"
                  >
                    使用中
                  </span>
                </div>
                <p class="relative z-10 text-[11px] leading-snug line-clamp-1 pr-20 text-[#7E5464]">
                  日系水彩垂枝樱花 + 樱兔萌宠 + 漫天落樱花瓣
                </p>
                <div class="relative z-10 flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-full bg-[#FDF4F7] border border-[#E06C88]/35" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#F9DCE6] border border-[#E06C88]/30" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#E06C88]" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#D4A36A]" />
                </div>
              </button>

              <!-- Edition 2: 🌌 Midsummer Starlight (仲夏星河) -->
              <button
                type="button"
                class="relative w-full h-[108px] overflow-hidden rounded-[20px] px-4 py-3.5 text-left transition-all pressable border-2 flex flex-col justify-between"
                :class="
                  ui.userTheme === 'starlight'
                    ? 'border-[#E8CA8C] shadow-[0_14px_30px_-10px_rgba(8,12,32,0.65)]'
                    : 'border-[#2E3A68]'
                "
                style="background: #0D1224"
                @click="selectTheme('starlight', $event)"
              >
                <img
                  src="/themes/starlight/theme-banner.jpg?v=2"
                  alt=""
                  class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
                />
                <div
                  class="pointer-events-none absolute inset-0"
                  style="background: linear-gradient(100deg, rgba(13, 18, 36, 0.88) 0%, rgba(16, 23, 46, 0.56) 46%, rgba(16, 23, 46, 0.04) 100%);"
                />
                <div class="relative z-10 flex items-center gap-2 pr-20">
                  <span class="text-[15px] font-semibold leading-none text-[#F2F4FC]">✨ 仲夏星河</span>
                  <span
                    v-if="ui.userTheme === 'starlight'"
                    class="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full bg-[#7C8CFF] text-white text-[10px] font-semibold leading-none"
                  >
                    使用中
                  </span>
                </div>
                <p class="relative z-10 text-[11px] leading-snug line-clamp-1 pr-20 text-[#C6D0EA]">
                  银河弯月插画 + 星月萌猫 + 萤火微光流星划空
                </p>
                <div class="relative z-10 flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-full bg-[#0D1224] border border-white/25" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#1E284D] border border-white/20" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#7C8CFF]" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#E8CA8C]" />
                </div>
              </button>

              <!-- Festival Card 1: 🧧 Chinese New Year Festive Edition (春节限定) -->
              <button
                type="button"
                class="relative w-full h-[108px] overflow-hidden rounded-[20px] px-4 py-3.5 text-left transition-all pressable border-2 flex flex-col justify-between"
                :class="
                  ui.userTheme === 'cny'
                    ? 'border-[#F5CE7A] shadow-[0_14px_30px_-10px_rgba(180,16,20,0.58)]'
                    : 'border-[#E6A652]/70'
                "
                style="background: #B51216"
                @click="selectTheme('cny', $event)"
              >
                <img
                  src="/themes/cny/theme-banner.jpg"
                  alt=""
                  class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
                />
                <div
                  class="pointer-events-none absolute inset-0"
                  style="background: linear-gradient(100deg, rgba(162, 12, 16, 0.90) 0%, rgba(168, 14, 18, 0.68) 48%, rgba(168, 14, 18, 0.04) 100%);"
                />
                <div class="relative z-10 flex items-center gap-2 pr-20">
                  <span class="text-[15px] font-semibold leading-none text-[#FFF7E8]">🧧 春节限定</span>
                  <span
                    v-if="ui.userTheme === 'cny'"
                    class="shrink-0 px-2 py-0.5 rounded-full bg-[#F5CE7A] text-[#7A1210] text-[10px] font-semibold leading-none"
                  >
                    使用中
                  </span>
                </div>
                <p class="relative z-10 text-[11px] leading-snug line-clamp-1 pr-20 text-[#FCE6C2]">
                  喜庆红金暖宣插画 + 萌年兽福字宫灯 + 烟花
                </p>
                <div class="relative z-10 flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-full bg-[#C41418] border border-[#F5CE7A]/60" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#FFF6E4]" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#EAB552]" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#7A1614] border border-white/25" />
                </div>
              </button>

              <!-- Festival Card 2: 🎄 Midnight Christmas Luxury Edition -->
              <button
                type="button"
                class="relative w-full h-[108px] overflow-hidden rounded-[20px] px-4 py-3.5 text-left transition-all pressable border-2 flex flex-col justify-between"
                :class="
                  ui.userTheme === 'christmas'
                    ? 'border-[#EBBF7C] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)]'
                    : 'border-[#333C54]'
                "
                style="background: #171C28"
                @click="selectTheme('christmas', $event)"
              >
                <img
                  src="/themes/christmas/theme-banner.jpg"
                  alt=""
                  class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
                />
                <div
                  class="pointer-events-none absolute inset-0"
                  style="background: linear-gradient(100deg, rgba(16, 20, 32, 0.88) 0%, rgba(18, 22, 35, 0.62) 48%, rgba(18, 22, 35, 0.04) 100%);"
                />
                <div class="relative z-10 flex items-center gap-2 pr-20">
                  <span class="text-[15px] font-semibold leading-none text-[#F6EFE6]">🎄 圣诞限定</span>
                  <span
                    v-if="ui.userTheme === 'christmas'"
                    class="shrink-0 px-2 py-0.5 rounded-full bg-[#DA586E] text-white text-[10px] font-semibold leading-none"
                  >
                    使用中
                  </span>
                </div>
                <p class="relative z-10 text-[11px] leading-snug line-clamp-1 pr-20 text-[#DED7CF]">
                  鎏金星夜圣诞插画 + 烛光松枝礼盒 + 飘雪
                </p>
                <div class="relative z-10 flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-full bg-[#151923] border border-white/25" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#DA586E]" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#EBBF7C]" />
                  <span class="w-3.5 h-3.5 rounded-full bg-[#6EB08A]" />
                </div>
              </button>
            </div>
          </div>

          <!-- Independent Festive Particle Toggle (Persisted to Backend) -->
          <div class="rounded-[18px] bg-white px-4 py-3.5 flex items-center justify-between border border-brand/10">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px]">{{ ui.isSakura ? '🌸' : ui.isStarlight ? '✨' : ui.isCny ? '🏮' : '❄️' }}</span>
              <div>
                <div class="text-[13.5px] font-medium text-ink">限定氛围动态特效</div>
                <div class="text-[11px] text-ink-muted">落樱花瓣 / 流星萤火 / 春节烟花 / 圣诞飘雪，切后台自动暂停零耗电</div>
              </div>
            </div>
            <van-switch
              :model-value="ui.snowEnabled"
              size="20px"
              :active-color="ui.themeConfig.switchActiveColor"
              @update:model-value="toggleSnow"
            />
          </div>

          <!-- Fingertip Touch Glow & Starlight Wishing Swipe Toggle -->
          <div class="rounded-[18px] bg-white px-4 py-3.5 flex items-center justify-between border border-brand/10">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px]">🌠</span>
              <div>
                <div class="text-[13.5px] font-medium text-ink">指尖微光与手划许愿流星</div>
                <div class="text-[11px] text-ink-muted">轻触飘散星尘花瓣 · 仲夏星河顶部划屏可放专属许愿流星</div>
              </div>
            </div>
            <van-switch
              v-model="ui.touchSparklesEnabled"
              size="20px"
              :active-color="ui.themeConfig.switchActiveColor"
            />
          </div>

          <!-- iPhone 3D Spatial Gyroscope Parallax Toggle -->
          <div class="rounded-[18px] bg-white px-4 py-3.5 flex items-center justify-between border border-brand/10">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px]">🪐</span>
              <div>
                <div class="text-[13.5px] font-medium text-ink">3D 裸眼景深视差</div>
                <div class="text-[11px] text-ink-muted">轻倾手机呈现锁屏级多层景深动态</div>
              </div>
            </div>
            <van-switch
              :model-value="ui.parallaxEnabled"
              size="20px"
              :active-color="ui.themeConfig.switchActiveColor"
              @update:model-value="toggleParallax"
            />
          </div>

          <!-- Smart Day / Night Auto Theme Switcher -->
          <div class="rounded-[18px] bg-white px-4 py-3.5 space-y-3 border border-brand/10">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <span class="text-[18px]">🌓</span>
                <div>
                  <div class="text-[13.5px] font-medium text-ink">智能昼夜自动换肤</div>
                  <div class="text-[11px] text-ink-muted">06:00–19:00 白昼清新 · 19:00 后自动切入星夜护眼皮肤</div>
                </div>
              </div>
              <van-switch
                :model-value="ui.autoDayNightEnabled"
                size="20px"
                :active-color="ui.themeConfig.switchActiveColor"
                @update:model-value="toggleAutoDayNight"
              />
            </div>
            <div v-if="ui.autoDayNightEnabled" class="grid grid-cols-2 gap-2 pt-2 border-t border-brand/10">
              <div class="space-y-1.5">
                <div class="text-[10.5px] font-medium text-ink-muted">☀️ 白昼主题</div>
                <div class="flex flex-wrap gap-1">
                  <button
                    v-for="t in DAY_THEME_CHOICES"
                    :key="t.id"
                    type="button"
                    class="px-2 py-1 rounded-lg text-[11px] font-medium border pressable"
                    :class="ui.autoDayTheme === t.id ? 'bg-brand text-white border-brand' : 'bg-brand-soft/45 text-ink border-brand/15'"
                    @click="setAutoPair('day', t.id)"
                  >
                    {{ t.label }}
                  </button>
                </div>
              </div>
              <div class="space-y-1.5">
                <div class="text-[10.5px] font-medium text-ink-muted">🌙 夜晚主题</div>
                <div class="flex flex-wrap gap-1">
                  <button
                    v-for="t in NIGHT_THEME_CHOICES"
                    :key="t.id"
                    type="button"
                    class="px-2 py-1 rounded-lg text-[11px] font-medium border pressable"
                    :class="ui.autoNightTheme === t.id ? 'bg-brand text-white border-brand' : 'bg-brand-soft/45 text-ink border-brand/15'"
                    @click="setAutoPair('night', t.id)"
                  >
                    {{ t.label }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- Sheet: Change Login Password -->
    <van-popup
      v-model:show="showPasswordSheet"
      position="bottom"
      teleport="body"
      round
      :close-on-click-overlay="!savingPwd"
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet space-y-4">
        <div class="sheet-grabber" />
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">修改登录密码</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">需连续输入两遍新密码核对，修改后其他设备自动退出</p>
          </div>
          <button
            type="button"
            class="icon-btn-white shrink-0"
            :disabled="savingPwd"
            @click="showPasswordSheet = false"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">当前原密码</label>
            <div class="input-affix-wrap !h-[44px]">
              <input
                v-model="pwdForm.oldPassword"
                :type="pwdVisibility.old ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="请输入当前密码"
              />
              <button
                type="button"
                class="p-1.5 -mr-1 text-ink-muted hover:text-ink transition-colors"
                :aria-label="pwdVisibility.old ? '隐藏原密码' : '显示原密码'"
                @click="pwdVisibility.old = !pwdVisibility.old"
              >
                <EyeOff v-if="pwdVisibility.old" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">设置新密码</label>
            <div class="input-affix-wrap !h-[44px]">
              <input
                v-model="pwdForm.newPassword"
                :type="pwdVisibility.next ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="请输入新密码（至少 6 位）"
              />
              <button
                type="button"
                class="p-1.5 -mr-1 text-ink-muted hover:text-ink transition-colors"
                :aria-label="pwdVisibility.next ? '隐藏新密码' : '显示新密码'"
                @click="pwdVisibility.next = !pwdVisibility.next"
              >
                <EyeOff v-if="pwdVisibility.next" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">确认新密码</label>
            <div class="input-affix-wrap !h-[44px]">
              <input
                v-model="pwdForm.confirmPassword"
                :type="pwdVisibility.confirm ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="请再次输入新密码"
                @keyup.enter="submitChangePassword"
              />
              <button
                type="button"
                class="p-1.5 -mr-1 text-ink-muted hover:text-ink transition-colors"
                :aria-label="pwdVisibility.confirm ? '隐藏确认密码' : '显示确认密码'"
                @click="pwdVisibility.confirm = !pwdVisibility.confirm"
              >
                <EyeOff v-if="pwdVisibility.confirm" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>

            <!-- Live Validation Feedback -->
            <div v-if="pwdForm.newPassword || pwdForm.confirmPassword" class="mt-2 space-y-1 text-[11.5px]">
              <div
                v-if="pwdForm.newPassword && pwdForm.newPassword.length < 6"
                class="text-status-danger-text flex items-center gap-1"
              >
                <span>• 新密码长度至少需要 6 位</span>
              </div>
              <div
                v-else-if="pwdForm.oldPassword && pwdForm.newPassword === pwdForm.oldPassword"
                class="text-status-danger-text flex items-center gap-1"
              >
                <span>• 新密码不能与当前原密码相同</span>
              </div>
              <div
                v-if="pwdForm.confirmPassword"
                class="flex items-center gap-1 font-medium"
                :class="
                  pwdForm.newPassword === pwdForm.confirmPassword
                    ? 'text-status-locked-text'
                    : 'text-status-danger-text'
                "
              >
                <span>
                  {{
                    pwdForm.newPassword === pwdForm.confirmPassword
                      ? '✓ 两次输入的新密码一致'
                      : '✕ 两次输入的新密码不一致，请核对'
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          :disabled="savingPwd"
          class="btn-unified w-full btn-rose text-white disabled:opacity-60"
          @click="submitChangePassword"
        >
          <Loader2 v-if="savingPwd" class="w-4 h-4 animate-spin shrink-0" />
          <span>{{ savingPwd ? '正在更新密码...' : '确认更新密码' }}</span>
        </button>
      </div>
    </van-popup>

    <!-- Sheet: Rename Online Device Label (Replaces native window.prompt) -->
    <van-popup
      v-model:show="showRenameSessionSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet space-y-4">
        <div class="sheet-grabber" />
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-[16.5px] font-semibold text-ink">修改设备备注名</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">起个好记的名字方便多端识别，留空则清除备注</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showRenameSessionSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <input
          v-model.trim="renameSessionForm.label"
          type="text"
          maxlength="30"
          placeholder="如：主理人 iPhone、工作室 iPad..."
          class="w-full input-silk px-3.5 h-[44px]"
          @keyup.enter="submitRenameSession"
        />
        <div class="flex gap-2.5">
          <button
            type="button"
            class="btn-unified btn-glass flex-1"
            @click="showRenameSessionSheet = false"
          >
            取消
          </button>
          <button
            type="button"
            :disabled="savingSessionLabel"
            class="btn-unified btn-rose text-white flex-1 disabled:opacity-60"
            @click="submitRenameSession"
          >
            {{ savingSessionLabel ? '保存中...' : '保存备注' }}
          </button>
        </div>
      </div>
    </van-popup>
    <WechatScriptsModal v-model:show="showScriptsModal" />
    <AchievementsModal v-model:show="showAchievementsModal" />
    <BeforeAfterModal v-model:show="showBeforeAfterModal" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import dayjs from 'dayjs';
import Compressor from 'compressorjs';
import { showConfirmDialog, showToast } from 'vant';
import {
  Award,
  Camera,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MessageCircleHeart,
  Palette,
  Pencil,
  Phone,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  WifiOff,
  X,
  Zap,
} from 'lucide-vue-next';
import http, { API_BASE_URL } from '@/api/http';
import { isFirebaseMode } from '@/lib/mode';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useDataSyncStore } from '@/stores/dataSync';
import { statusMeta } from '@/utils/format';
import { formatLunarMonthDay } from '@/utils/lunarFormat';
import { copyToClipboard } from '@/utils/clipboard';
import { formatLastSyncTime, offlineState } from '@/utils/offlineCache';
import { safeTelHref } from '@/utils/safeUrl';
import {
  IconCalendarSync,
  IconCosmeticCase,
  IconLipstick,
  IconLoveNote,
  IconPosterCard,
  IconSilkLink,
  IconVanityMirror,
} from '@/components/icons/BeautyIcons';
import CuteEmptyState from '@/components/CuteEmptyState.vue';
import StudioAvatar from '@/components/StudioAvatar.vue';
import WechatScriptsModal from '@/components/WechatScriptsModal.vue';
import AchievementsModal from '@/components/AchievementsModal.vue';
import BeforeAfterModal from '@/components/BeforeAfterModal.vue';
import { requestParallaxPermissionIfNeeded } from '@/composables/useParallax';
import { THEME_LIST, THEME_MAP } from '@/theme/themes';
import type { AppThemeId, CalendarReminder, ClientItem, Order, UserSession } from '@/types';

defineOptions({ name: 'ProfileView' });

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const dataSync = useDataSyncStore();

const dailyThemes = THEME_LIST.filter((t) => t.group === 'daily');

// Time-aware playful greeting for hero card
const timeGreeting = computed(() => {
  if (ui.isSakura) {
    return '春日樱吹雪 · 愿每场妆造如樱花般轻盈浪漫 🌸';
  }
  if (ui.isStarlight) {
    return '仲夏星河 · 愿星光与萤火点亮你的每一场高光 ✨';
  }
  if (ui.isCny) {
    return '春节限定 · 愿新年妆造红火顺遂 🧧';
  }
  if (ui.isChristmas) {
    return '圣诞星夜 · 愿每场妆造皆闪耀 🎄';
  }
  const hour = new Date().getHours();
  if (hour < 6) return '凌晨出妆辛苦啦 · 星光伴你同行';
  if (hour < 11) return '早安主理人 · 今天也要元气满满';
  if (hour < 14) return '午间小憩 · 给灵感充点甜';
  if (hour < 18) return '午后柔光 · 每一笔都恰到好处';
  return '夜色温柔 · 好梦留给明日新娘';
});

// Theme Switcher (Backend-persisted across devices)
const showThemeSheet = ref(false);
const showScriptsModal = ref(false);
const showAchievementsModal = ref(false);
const showBeforeAfterModal = ref(false);
const syncingOffline = ref(false);

const DAY_THEME_CHOICES: Array<{ id: AppThemeId; label: string }> = [
  { id: 'sakura', label: '樱吹雪' },
  { id: 'light', label: '极简白' },
  { id: 'mint', label: '嫩绿' },
  { id: 'oatmeal', label: '燕麦' },
];

const NIGHT_THEME_CHOICES: Array<{ id: AppThemeId; label: string }> = [
  { id: 'starlight', label: '仲夏星河' },
  { id: 'dark', label: '曜石黑' },
  { id: 'forest', label: '暗夜松林' },
  { id: 'christmas', label: '圣诞夜' },
];

async function toggleParallax(val: boolean) {
  if (val) {
    await requestParallaxPermissionIfNeeded();
  }
  ui.parallaxEnabled = val;
  showToast(val ? '已开启 3D 景深视差 🪐' : '已关闭 3D 景深视差');
}

function toggleAutoDayNight(val: boolean) {
  ui.autoDayNightEnabled = val;
  if (val) {
    ui.evaluateAutoDayNight(true);
    showToast('已开启智能昼夜换肤 🌓');
  } else {
    showToast('已关闭自动昼夜换肤');
  }
}

function setAutoPair(slot: 'day' | 'night', theme: AppThemeId) {
  if (slot === 'day') ui.autoDayTheme = theme;
  else ui.autoNightTheme = theme;
  ui.evaluateAutoDayNight(true);
}

async function syncOfflinePackNow() {
  if (syncingOffline.value) return;
  if (!navigator.onLine) {
    return showToast('当前处于离线状态，恢复网络后可更新本地缓存');
  }
  syncingOffline.value = true;
  try {
    const now = dayjs();
    const next = now.add(1, 'month');
    const [ordersRes] = await Promise.all([
      http.get('/orders', { params: { status: 'ALL' } }),
      http.get('/calendar/month', { params: { year: now.year(), month: now.month() + 1 } }),
      http.get('/calendar/month', { params: { year: next.year(), month: next.month() + 1 } }),
      http.get('/reminders'),
      http.get('/packages'),
      http.get('/clients'),
      http.get('/stats/overview', { params: { year: now.year(), month: now.month() + 1, mode: 'service_date' } }),
    ]);
    const list = (ordersRes.data?.orders || []).slice(0, 15);
    await Promise.all(list.map((o: any) => http.get(`/orders/${o.id}`).catch(() => null)));
    showToast(`离线包已同步（已缓存 ${list.length} 场行程详情）✨`);
  } catch {
    showToast('同步部分失败，请稍后重试');
  } finally {
    syncingOffline.value = false;
  }
}

async function selectTheme(theme: AppThemeId, evt?: MouseEvent) {
  ui.setUserTheme(theme, evt);
  const cfg = THEME_MAP[theme] || THEME_MAP.light;
  try {
    await auth.updateProfile({ theme });
    showToast(`${cfg.emoji} 已切换至${cfg.name}主题`);
  } catch {
    showToast('本地已切换，云端同步稍后重试');
  }
}

async function toggleSnow(val: boolean) {
  ui.setSnowEnabled(val);
  try {
    await auth.updateProfile({ snowEnabled: val });
  } catch {
    // non-fatal
  }
}

async function toggleBookingInquiry(val: boolean) {
  try {
    await auth.updateProfile({ allowBookingInquiry: val });
    showToast(val ? '已开启公开页在线预约意向' : '已关闭公开页在线预约意向');
  } catch {
    showToast('设置保存失败，请稍后重试');
  }
}

function downloadIosAppProfile() {
  const url = `${window.location.origin}/profile.mobileconfig`;
  showToast({
    message: '正在下载描述文件，完成后请前往手机「设置 → 已下载描述文件」手动安装',
    duration: 3800,
  });
  window.location.href = url;
}

function openClientFullDetail(clientId: string) {
  showClientsSheet.value = false;
  router.push(`/clients/${clientId}`);
}

const avatarPresets = [
  { id: 'preset:ribbon', label: '丝带结' },
  { id: 'preset:crown', label: '珍珠冠' },
  { id: 'preset:tulip', label: '郁金香' },
  { id: 'preset:butterfly', label: '粉蝶梦' },
];

const playfulQuotes = [
  '每一笔粉黛，都是双向奔赴的浪漫 ✨',
  '今天也要把新娘画成在逃公主 👑',
  '早起化妆很困，但看到你笑就值得 🌷',
  '手里有刷子，眼里有星光 💫',
  '慢慢变美，档期留给最懂你的人 🎀',
];

// Profile Card Editor
const showProfileEditor = ref(false);
const savingProfile = ref(false);
const uploadingAvatar = ref(false);
const profileForm = reactive({
  studioName: '',
  phone: '',
  avatarUrl: null as string | null,
  bio: '',
});

function openProfileEditor() {
  profileForm.studioName = auth.user?.studioName || '嘻嘻化妆室';
  profileForm.phone = auth.user?.phone || '';
  profileForm.avatarUrl = auth.user?.avatarUrl || null;
  profileForm.bio = auth.user?.bio || '每一笔粉黛，都是双向奔赴的浪漫 ✨';
  showProfileEditor.value = true;
}

function onAvatarFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploadingAvatar.value = true;
  new Compressor(file, {
    quality: 0.82,
    maxWidth: 512,
    maxHeight: 512,
    async success(compressed) {
      try {
        const fd = new FormData();
        fd.append('file', compressed, file.name);
        const { data } = await http.post('/upload', fd);
        profileForm.avatarUrl = data.url;
        showToast('头像已上传');
      } catch (err: any) {
        showToast(err?.response?.data?.error || '头像上传失败');
      } finally {
        uploadingAvatar.value = false;
        input.value = '';
      }
    },
    error() {
      uploadingAvatar.value = false;
      input.value = '';
      showToast('头像压缩失败，请重试');
    },
  });
}

async function saveProfileCard() {
  if (!profileForm.studioName.trim()) {
    return showToast('请输入工作室或化妆师昵称');
  }
  savingProfile.value = true;
  try {
    await auth.updateProfile({
      studioName: profileForm.studioName.trim(),
      phone: profileForm.phone.trim() || null,
      avatarUrl: profileForm.avatarUrl,
      bio: profileForm.bio.trim() || '每一笔粉黛，都是双向奔赴的浪漫 ✨',
    });
    showProfileEditor.value = false;
    showToast('名片装扮已更新');
  } catch (err: any) {
    showToast(err?.response?.data?.error || '保存失败，请重试');
  } finally {
    savingProfile.value = false;
  }
}

// Clients
const showClientsSheet = ref(false);
const loadingClients = ref(false);
const clients = ref<ClientItem[]>([]);
const clientSearch = ref('');
const clientFilter = ref<'ALL' | 'PENDING_BALANCE' | 'REPEAT'>('ALL');
const expandedClientIds = ref<Set<string>>(new Set());

const clientFilterTabs = [
  { value: 'ALL' as const, label: '全部新娘' },
  { value: 'PENDING_BALANCE' as const, label: '有待收尾款' },
  { value: 'REPEAT' as const, label: '多单回头客' },
];

const filteredClients = computed(() => {
  const q = clientSearch.value.trim().toLowerCase();
  return clients.value.filter((c) => {
    if (clientFilter.value === 'PENDING_BALANCE' && !(c.pendingBalance && c.pendingBalance > 0)) return false;
    if (clientFilter.value === 'REPEAT' && (c.orderCount || 0) < 2) return false;
    if (!q) return true;
    return [c.name, c.phone, c.wechat, c.skinType, c.allergyNote, c.hairNote, c.source]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });
});

function toggleClientExpand(id: string) {
  const next = new Set(expandedClientIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expandedClientIds.value = next;
}

function jumpToOrder(orderId: string) {
  showClientsSheet.value = false;
  router.push(`/orders/${orderId}`);
}

const showEditClientSheet = ref(false);
const savingClient = ref(false);
const editClientForm = reactive({
  id: '',
  name: '',
  phone: '',
  wechat: '',
  source: '',
  skinType: '',
  hairNote: '',
  allergyNote: '',
});

function openEditClient(c: ClientItem) {
  editClientForm.id = c.id;
  editClientForm.name = c.name || '';
  editClientForm.phone = c.phone || '';
  editClientForm.wechat = c.wechat || '';
  editClientForm.source = c.source || '';
  editClientForm.skinType = c.skinType || '';
  editClientForm.hairNote = c.hairNote || '';
  editClientForm.allergyNote = c.allergyNote || '';
  showEditClientSheet.value = true;
}

async function saveClientEdit() {
  if (!editClientForm.name.trim()) return showToast('请填写客户姓名');
  savingClient.value = true;
  try {
    const { data } = await http.put(`/clients/${editClientForm.id}`, {
      name: editClientForm.name.trim(),
      phone: editClientForm.phone.trim() || null,
      wechat: editClientForm.wechat.trim() || null,
      source: editClientForm.source.trim() || null,
      skinType: editClientForm.skinType.trim() || null,
      hairNote: editClientForm.hairNote.trim() || null,
      allergyNote: editClientForm.allergyNote.trim() || null,
    });
    const idx = clients.value.findIndex((c) => c.id === editClientForm.id);
    if (idx !== -1) {
      clients.value[idx] = { ...clients.value[idx], ...data.client };
    }
    showEditClientSheet.value = false;
    showToast('客户档案已保存');
  } finally {
    savingClient.value = false;
  }
}

async function deleteClientArchive(c: ClientItem) {
  try {
    await showConfirmDialog({
      title: '删除客户档案',
      message: `确认移除「${c.name}」的档案记录吗？（已排订单本身不会被删除）`,
      confirmButtonText: '确认删除',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/clients/${c.id}`);
    clients.value = clients.value.filter((item) => item.id !== c.id);
    showToast('档案已移除');
  } catch {
    // cancelled
  }
}

async function copyText(text: string, successMsg: string) {
  await copyToClipboard(text, successMsg);
}

const showChecklistSheet = ref(false);
const checklistItems = ref<string[]>([]);
const newChecklistItem = ref('');
const editingChecklistIdx = ref<number | null>(null);
const editingChecklistText = ref('');

const showNoticeSheet = ref(false);
const noticeItems = ref<string[]>([]);
const newNoticeItem = ref('');
const editingNoticeIdx = ref<number | null>(null);
const editingNoticeText = ref('');

const showSessionsSheet = ref(false);
const loadingSessions = ref(false);
const sessions = ref<UserSession[]>([]);

const showRecycleSheet = ref(false);
const recycleTab = ref<'orders' | 'reminders'>('orders');
const loadingRecycle = ref(false);
const deletedOrders = ref<Order[]>([]);
const deletedReminders = ref<CalendarReminder[]>([]);

// Password Sheet & Logout
const showPasswordSheet = ref(false);
const savingPwd = ref(false);
const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
});
const pwdVisibility = reactive({
  old: false,
  next: false,
  confirm: false,
});

function openPasswordSheet() {
  pwdForm.oldPassword = '';
  pwdForm.newPassword = '';
  pwdForm.confirmPassword = '';
  pwdVisibility.old = false;
  pwdVisibility.next = false;
  pwdVisibility.confirm = false;
  showPasswordSheet.value = true;
}

async function submitChangePassword() {
  if (!pwdForm.oldPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
    return showToast('请完整填写原密码、新密码与确认密码');
  }
  if (pwdForm.newPassword.length < 6) {
    return showToast('新密码至少需要 6 位');
  }
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    return showToast('两次输入的新密码不一致');
  }
  if (pwdForm.newPassword === pwdForm.oldPassword) {
    return showToast('新密码不能与当前原密码相同');
  }
  savingPwd.value = true;
  try {
    await http.post('/auth/change-password', {
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword,
    });
    pwdForm.oldPassword = '';
    pwdForm.newPassword = '';
    pwdForm.confirmPassword = '';
    showPasswordSheet.value = false;
    showToast('密码已更新 ✨');
  } catch (err: any) {
    showToast(err?.response?.data?.error || '密码修改失败');
  } finally {
    savingPwd.value = false;
  }
}

async function handleLogout() {
  try {
    await showConfirmDialog({
      title: '退出登录',
      message: '确定要退出当前账号吗？',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await auth.logout();
    router.replace('/login');
  } catch {
    // cancelled
  }
}

async function openClients() {
  showClientsSheet.value = true;
  loadingClients.value = true;
  try {
    const { data } = await http.get('/clients');
    clients.value = data.clients || [];
  } catch {
    showToast('加载客户档案失败');
  } finally {
    loadingClients.value = false;
  }
}

function openChecklistTpl() {
  checklistItems.value = [...(auth.user?.checklistTemplate || [])];
  newChecklistItem.value = '';
  editingChecklistIdx.value = null;
  showChecklistSheet.value = true;
}

async function persistChecklist(next: string[], toastMsg?: string) {
  const prev = [...checklistItems.value];
  checklistItems.value = next;
  try {
    await auth.updateProfile({ checklistTemplate: next });
    if (toastMsg) showToast(toastMsg);
  } catch {
    checklistItems.value = prev;
    showToast('保存清单失败，请重试');
  }
}

async function addChecklistItem() {
  const val = newChecklistItem.value.trim();
  if (!val) return showToast('请输入清单物品名称');
  newChecklistItem.value = '';
  await persistChecklist([...checklistItems.value, val], '已添加到清单');
}

function startEditChecklistItem(idx: number) {
  editingChecklistIdx.value = idx;
  editingChecklistText.value = checklistItems.value[idx] || '';
}

async function confirmEditChecklistItem(idx: number) {
  const val = editingChecklistText.value.trim();
  if (!val) return showToast('内容不能为空');
  const next = [...checklistItems.value];
  next[idx] = val;
  editingChecklistIdx.value = null;
  await persistChecklist(next, '已保存修改');
}

async function removeChecklistItem(idx: number) {
  const next = checklistItems.value.filter((_, i) => i !== idx);
  if (editingChecklistIdx.value === idx) editingChecklistIdx.value = null;
  await persistChecklist(next, '已删除');
}

function parseNoticeItems(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(?:\d+[\.、\)）]|[•·\-])\s*/, '').trim())
    .filter(Boolean);
}

function serializeNoticeItems(items: string[]): string {
  return items.map((line, i) => `${i + 1}. ${line}`).join('\n');
}

function openNoticeTpl() {
  noticeItems.value = parseNoticeItems(auth.user?.noticeTemplate || '');
  newNoticeItem.value = '';
  editingNoticeIdx.value = null;
  showNoticeSheet.value = true;
}

async function persistNoticeItems(next: string[], toastMsg?: string) {
  const prev = [...noticeItems.value];
  noticeItems.value = next;
  try {
    await auth.updateProfile({ noticeTemplate: serializeNoticeItems(next) });
    if (toastMsg) showToast(toastMsg);
  } catch {
    noticeItems.value = prev;
    showToast('保存妆前贴士失败，请重试');
  }
}

async function addNoticeItem() {
  const val = newNoticeItem.value.trim();
  if (!val) return showToast('请输入妆前贴士内容');
  newNoticeItem.value = '';
  await persistNoticeItems([...noticeItems.value, val], '已添加到妆前贴士');
}

function startEditNoticeItem(idx: number) {
  editingNoticeIdx.value = idx;
  editingNoticeText.value = noticeItems.value[idx] || '';
}

async function confirmEditNoticeItem(idx: number) {
  const val = editingNoticeText.value.trim();
  if (!val) return showToast('内容不能为空');
  const next = [...noticeItems.value];
  next[idx] = val;
  editingNoticeIdx.value = null;
  await persistNoticeItems(next, '已保存修改');
}

async function removeNoticeItem(idx: number) {
  const next = noticeItems.value.filter((_, i) => i !== idx);
  if (editingNoticeIdx.value === idx) editingNoticeIdx.value = null;
  await persistNoticeItems(next, '已删除');
}

async function copyPublicSchedule() {
  const url = `${window.location.origin}/s/${auth.user?.shareToken}`;
  await copyText(url, '已复制脱敏档期链接');
}

function previewPublicSchedule() {
  if (auth.user?.shareToken) {
    router.push(`/s/${auth.user.shareToken}`);
  }
}

async function copyIcsLink() {
  if (isFirebaseMode) {
    try {
      const { buildAllOrdersIcs } = await import('@/api/firebaseBackend');
      const ics = await buildAllOrdersIcs();
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `晴记档期-${auth.user?.studioName || '嘻嘻化妆室'}.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('已导出日历文件，可直接导入 iPhone 日历');
    } catch {
      showToast('导出日历失败');
    }
    return;
  }
  const token = auth.user?.calendarToken;
  if (!token) {
    showToast('日历订阅密钥加载中，请稍后再试');
    return;
  }
  const base = API_BASE_URL.startsWith('http') ? API_BASE_URL : `${window.location.origin}${API_BASE_URL}`;
  const url = `${base}/public/calendar/${token}.ics`;
  const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isIos) {
    // Copy HTTPS URL as silent fallback (e.g. inside WeChat), then invoke native iOS Calendar Subscribe modal via webcal://
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('正在唤起苹果日历订阅（链接已同步复制）');
    const webcalUrl = url.replace(/^https?:\/\//i, 'webcal://');
    setTimeout(() => {
      window.location.href = webcalUrl;
    }, 180);
    return;
  }

  await copyText(url, '已复制苹果日历订阅链接');
}

// iPhone Shortcuts Expense Reporting
const showShortcutSheet = ref(false);
const resettingShortcutToken = ref(false);

const shortcutApiUrl = computed(() => {
  const base = API_BASE_URL.startsWith('http') ? API_BASE_URL : `${window.location.origin}${API_BASE_URL}`;
  return `${base}/expenses/shortcut`;
});

const maskedShortcutToken = computed(() => {
  const t = auth.user?.shortcutToken;
  if (!t) return '密钥加载中...';
  return `${t.slice(0, 8)}••••••••••••••••••••${t.slice(-8)}`;
});

async function openShortcutSheet() {
  showShortcutSheet.value = true;
  if (!auth.user?.shortcutToken) {
    await auth.fetchMe();
  }
}

async function copyShortcutToken() {
  if (!auth.user?.shortcutToken) {
    showToast('密钥加载中，请稍后再试');
    return;
  }
  await copyText(auth.user.shortcutToken, '已复制专属快捷指令密钥');
}

async function resetShortcutToken() {
  try {
    await showConfirmDialog({
      title: '重置快捷指令密钥',
      message: '重置后旧密钥立即失效，需要把新密钥重新粘贴到 iPhone 快捷指令中，确定重置吗？',
    });
    resettingShortcutToken.value = true;
    const { data } = await http.post('/auth/reset-shortcut-token');
    if (auth.user && data?.shortcutToken) {
      auth.user = { ...auth.user, shortcutToken: data.shortcutToken };
    }
    showToast('已生成新的快捷指令密钥');
  } catch {
    // cancelled
  } finally {
    resettingShortcutToken.value = false;
  }
}

async function openSessions() {
  sessions.value = [];
  showSessionsSheet.value = true;
  loadingSessions.value = true;
  try {
    const { data } = await http.get('/auth/sessions');
    sessions.value = data.sessions || [];
  } catch {
    showToast('加载在线设备失败');
  } finally {
    loadingSessions.value = false;
  }
}

async function kickSession(id: string) {
  try {
    await http.delete(`/auth/sessions/${id}`);
    sessions.value = sessions.value.filter((s) => s.id !== id);
    showToast('已移除该设备');
  } catch {
    showToast('移除设备失败，请重试');
  }
}

const showRenameSessionSheet = ref(false);
const savingSessionLabel = ref(false);
const renameSessionForm = reactive<{ target: UserSession | null; label: string }>({
  target: null,
  label: '',
});

function renameSession(s: UserSession) {
  renameSessionForm.target = s;
  renameSessionForm.label = s.deviceLabel || '';
  showRenameSessionSheet.value = true;
}

async function submitRenameSession() {
  const s = renameSessionForm.target;
  if (!s || savingSessionLabel.value) return;
  savingSessionLabel.value = true;
  try {
    const label = renameSessionForm.label.trim();
    const { data } = await http.patch(`/auth/sessions/${s.id}/label`, { label });
    s.deviceLabel = data?.deviceLabel ?? label;
    showRenameSessionSheet.value = false;
    showToast('设备备注已更新');
  } catch {
    showToast('更新备注失败');
  } finally {
    savingSessionLabel.value = false;
  }
}

async function openRecycleBin() {
  showRecycleSheet.value = true;
  loadingRecycle.value = true;
  try {
    const [ordersRes, remRes] = await Promise.all([
      http.get('/orders', { params: { deleted: 'true' } }),
      http.get('/reminders', { params: { deleted: 'true' } }),
    ]);
    deletedOrders.value = ordersRes.data.orders || [];
    deletedReminders.value = remRes.data.reminders || [];
  } catch {
    showToast('加载回收站失败');
  } finally {
    loadingRecycle.value = false;
  }
}

async function restoreOrder(id: string) {
  try {
    await http.post(`/orders/${id}/restore`);
    deletedOrders.value = deletedOrders.value.filter((o) => o.id !== id);
    dataSync.bump('orders', 'finance');
    showToast('行程已恢复');
  } catch (err: any) {
    if (err?.response?.status === 409 && err?.response?.data?.code === 'SCHEDULE_CONFLICT') {
      const conflicts = err.response.data.conflicts || [];
      const first = conflicts[0];
      try {
        await showConfirmDialog({
          title: '恢复撞档提醒',
          message: `该行程与「${first?.clientName || '已有行程'}（${first?.reason || '时间冲突'}）」冲突，确定仍要强制恢复吗？`,
          confirmButtonText: '强制恢复',
        });
        await http.post(`/orders/${id}/restore`, { force: true });
        deletedOrders.value = deletedOrders.value.filter((o) => o.id !== id);
        dataSync.bump('orders', 'finance');
        showToast('已强制恢复行程');
      } catch {
        // cancelled
      }
      return;
    }
    showToast(err?.response?.data?.error || '恢复失败');
  }
}

async function editDeletedOrder(id: string) {
  try {
    await http.post(`/orders/${id}/restore`, { force: true });
    deletedOrders.value = deletedOrders.value.filter((o) => o.id !== id);
    dataSync.bump('orders', 'finance');
    showRecycleSheet.value = false;
    router.push(`/orders/${id}/edit`);
  } catch (err: any) {
    showToast(err?.response?.data?.error || '恢复失败');
  }
}

async function permanentDelete(id: string) {
  try {
    await showConfirmDialog({
      title: '彻底删除行程',
      message: '彻底删除后无法恢复，关联的助理费用记录也将同步清除，确认删除吗？',
      confirmButtonText: '彻底删除',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/orders/${id}?permanent=true`);
    deletedOrders.value = deletedOrders.value.filter((o) => o.id !== id);
    dataSync.bump('orders', 'finance', 'clients');
    showToast('已彻底删除');
  } catch {
    // cancelled
  }
}

async function restoreReminder(id: string) {
  try {
    await http.post(`/reminders/${id}/restore`);
    deletedReminders.value = deletedReminders.value.filter((r) => r.id !== id);
    dataSync.bump('reminders');
    showToast('提醒已恢复');
  } catch {
    showToast('恢复提醒失败');
  }
}

async function editDeletedReminder(rem: CalendarReminder) {
  try {
    await http.post(`/reminders/${rem.id}/restore`);
    deletedReminders.value = deletedReminders.value.filter((r) => r.id !== rem.id);
    dataSync.bump('reminders');
    showRecycleSheet.value = false;
    router.push({ path: '/orders/new', query: { date: rem.solarDate, tab: 'reminder', reminderId: rem.id } });
  } catch {
    showToast('恢复提醒失败');
  }
}

async function permanentDeleteReminder(id: string) {
  try {
    await showConfirmDialog({
      title: '彻底删除提醒',
      message: '彻底删除后无法恢复，确认删除这条提醒吗？',
      confirmButtonText: '彻底删除',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/reminders/${id}?permanent=true`);
    deletedReminders.value = deletedReminders.value.filter((r) => r.id !== id);
    dataSync.bump('reminders');
    showToast('提醒已彻底删除');
  } catch {
    // cancelled
  }
}

async function emptyRecycleBin() {
  try {
    if (recycleTab.value === 'orders') {
      await showConfirmDialog({
        title: '清空订单回收站',
        message: `将永久删除这 ${deletedOrders.value.length} 条行程，并自动清理无关联订单的客户档案，无法恢复。`,
        confirmButtonText: '确认清空',
        confirmButtonColor: ui.themeConfig.switchActiveColor,
      });
      await http.delete('/orders/trash/empty');
      deletedOrders.value = [];
      dataSync.bump('orders', 'finance', 'clients');
      showToast('订单回收站已清空');
    } else {
      await showConfirmDialog({
        title: '清空提醒回收站',
        message: `将永久删除这 ${deletedReminders.value.length} 条提醒事项，无法恢复。`,
        confirmButtonText: '确认清空',
        confirmButtonColor: ui.themeConfig.switchActiveColor,
      });
      await http.delete('/reminders/trash/empty');
      deletedReminders.value = [];
      dataSync.bump('reminders');
      showToast('提醒回收站已清空');
    }
  } catch {
    // cancelled
  }
}
</script>

<style scoped>
.hero-studio-card {
  border-radius: 28px;
  padding: 20px;
  background: var(--t-velvet-bg);
  border: 1px solid var(--t-velvet-border);
  box-shadow: var(--t-card-shadow);
}
.hero-studio-card.is-christmas {
  background: linear-gradient(145deg, #1B2030 0%, #161A26 56%, #211B29 100%);
  border: 1px solid rgba(235, 191, 124, 0.28);
  box-shadow:
    0 18px 36px -14px rgba(0, 0, 0, 0.56),
    inset 0 1px 0 rgba(255, 240, 212, 0.14);
}
.hero-studio-card.is-cny {
  background: linear-gradient(155deg, #FFFBF0 0%, #FFF4DF 56%, #FFECD0 100%);
  border: 1.5px solid rgba(235, 182, 96, 0.92);
  box-shadow:
    0 16px 34px -14px rgba(102, 6, 10, 0.44),
    inset 0 1px 0 rgba(255, 250, 235, 0.80);
}
.hero-orb {
  position: absolute;
  border-radius: 9999px;
  pointer-events: none;
  filter: blur(22px);
}
.hero-orb-1 {
  width: 140px;
  height: 140px;
  top: -46px;
  right: -24px;
  background: radial-gradient(circle, rgb(var(--c-brand) / 0.20) 0%, rgb(var(--c-brand) / 0) 70%);
}
.hero-orb-2 {
  width: 120px;
  height: 120px;
  bottom: -48px;
  left: 16px;
  background: radial-gradient(circle, rgb(var(--c-champagne) / 0.20) 0%, rgb(var(--c-champagne) / 0) 70%);
}
.avatar-ring {
  padding: 3px;
  border-radius: 9999px;
  background: linear-gradient(135deg, rgb(var(--c-brand-light)) 0%, rgb(var(--c-surface)) 52%, rgb(var(--c-brand-soft)) 100%);
  box-shadow: 0 8px 18px -8px rgba(0, 0, 0, 0.22);
}
.profile-dark-surface .icon-squircle {
  background: rgb(var(--c-brand-deep) / 0.11);
  border: 1px solid var(--van-border-color);
  color: rgb(var(--c-brand-deep));
}
.profile-theme-dark .avatar-ring {
  background: linear-gradient(135deg, #4E5468 0%, #242836 52%, #68708A 100%);
  box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.62);
}
.profile-theme-forest .avatar-ring {
  background: linear-gradient(135deg, #D2B47A 0%, #3A7D5E 52%, #182921 100%);
  box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.56);
}
.profile-theme-christmas .avatar-ring {
  background: linear-gradient(135deg, #EBBF7C 0%, #DA586E 52%, #2B2234 100%);
  box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.56);
}
.profile-theme-cny .avatar-ring {
  background: linear-gradient(135deg, #F5CE7A 0%, #FFF7E8 52%, #E02A2E 100%);
  box-shadow: 0 8px 20px -6px rgba(154, 14, 18, 0.36);
}
.menu-row {
  @apply w-full px-2.5 py-3 rounded-[16px] flex items-center justify-between text-[14px] text-ink active:bg-brand-soft/45 transition-colors;
}
.icon-squircle {
  @apply w-9 h-9 rounded-[13px] flex items-center justify-center shrink-0;
}
</style>
