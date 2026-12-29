<template>
  <div class="h-full flex flex-col silk-mesh-bg overflow-hidden">
    <!-- Adaptive Top Header: Transparent at rest -> Smoothly fades to UI Pink on scroll -->
    <header class="nav-adaptive px-4 pb-3 flex items-center justify-between" :style="headerStyle">
      <button
        type="button"
        class="ios27-icon-btn"
        aria-label="返回"
        @click="router.back()"
      >
        <ChevronLeft class="w-[17px] h-[17px]" />
      </button>
      <h1 class="text-[17px] font-semibold text-ink">新娘妆造档案</h1>
      <div v-if="order" class="flex items-center gap-1.5">
        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="电子确认单"
          @click="showReceiptModal = true"
        >
          <FileImage class="w-[16px] h-[16px]" />
        </button>
        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="编辑订单"
          @click="router.push(`/orders/${order.id}/edit`)"
        >
          <Pencil class="w-[16px] h-[16px]" />
        </button>
      </div>
      <div v-else class="w-[34px]" />
    </header>

    <!-- Scrollable Detail Content -->
    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-6" @scroll.passive="onPaneScroll">
      <div class="relative min-h-[480px]">
        <!-- 1:1 Pixel-Matched Overlay Skeleton -->
        <Transition name="skeleton-dissolve">
          <div v-if="loading" class="absolute inset-0 z-20 space-y-4 pointer-events-none">
            <div class="card-soft p-5 space-y-4">
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3">
                  <div class="skeleton-box w-12 h-12 rounded-[18px] shrink-0" />
                  <div class="space-y-2">
                    <div class="skeleton-box h-5 w-36 rounded-lg" />
                    <div class="skeleton-box h-3.5 w-24 rounded-full" />
                  </div>
                </div>
                <div class="skeleton-box h-6 w-16 rounded-full" />
              </div>
              <div class="skeleton-box h-4 w-52 rounded-full" />
              <div class="skeleton-box h-[108px] w-full rounded-[20px]" />
            </div>
            <div class="card-soft p-5 space-y-3">
              <div class="skeleton-box h-4 w-28 rounded-lg" />
              <div class="skeleton-box h-4 w-full rounded-full" />
              <div class="skeleton-box h-12 w-full rounded-2xl" />
            </div>
            <div class="card-soft p-5 space-y-2.5">
              <div class="skeleton-box h-4 w-32 rounded-lg" />
              <div class="skeleton-box h-11 w-full rounded-2xl" />
              <div class="skeleton-box h-11 w-full rounded-2xl" />
            </div>
          </div>
        </Transition>

        <div v-if="order" class="space-y-4">
        <!-- Bridal Vanity Hero Card -->
        <section
          class="card-soft p-5 relative overflow-hidden stagger-item"
          :style="ui.themeConfig.orderHeroStyle"
        >
          <template v-if="ui.isChristmas">
            <img
              src="/themes/christmas/night-vanity-hero.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-38"
            />
            <div
              class="pointer-events-none absolute inset-0"
              style="background: linear-gradient(96deg, rgba(23,28,40,0.96) 0%, rgba(23,28,40,0.82) 56%, rgba(23,28,40,0.28) 100%);"
            />
          </template>
          <template v-else-if="ui.isSakura">
            <img
              src="/themes/sakura/card-profile.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
            />
            <div
              class="pointer-events-none absolute inset-0"
              style="background: linear-gradient(100deg, rgba(255,250,252,0.92) 0%, rgba(255,250,252,0.78) 54%, rgba(255,250,252,0.12) 100%);"
            />
          </template>
          <template v-else-if="ui.isStarlight">
            <img
              src="/themes/starlight/card-profile.jpg?v=2"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
            />
            <div
              class="pointer-events-none absolute inset-0"
              style="background: linear-gradient(100deg, rgba(20,27,52,0.94) 0%, rgba(20,27,52,0.78) 54%, rgba(20,27,52,0.18) 100%);"
            />
          </template>
          <template v-else-if="ui.isCny">
            <img
              src="/themes/cny/card-orders.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-90"
            />
            <div
              class="pointer-events-none absolute inset-0"
              style="background: linear-gradient(100deg, rgba(255,250,238,0.94) 0%, rgba(255,250,238,0.82) 54%, rgba(255,250,238,0.18) 100%);"
            />
          </template>
          <div class="relative z-10 flex items-start justify-between gap-2">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                class="w-12 h-12 rounded-[18px] bg-gradient-to-br flex items-center justify-center text-[18px] font-semibold shadow-sm pressable shrink-0"
                :class="serviceCategoryVisual(order.serviceType).avatarBg"
                @click="openClientArchive"
              >
                {{ order.clientName.slice(0, 1) }}
              </button>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    class="text-[19px] font-semibold text-ink hover:text-brand-deep transition-colors truncate"
                    @click="openClientArchive"
                  >
                    {{ order.clientName }}
                  </button>
                  <span class="px-2 py-0.5 rounded-full bg-white text-brand-deep text-[11px] font-medium shadow-sm shrink-0">
                    {{ getRelativeDayLabel(order.serviceDate) }}
                  </span>
                </div>
                <p class="text-[13px] text-ink-secondary mt-0.5 break-words">
                  {{ order.serviceType }}
                  <span v-if="order.clientId" class="text-[11px] text-brand-deep/80 ml-1 whitespace-nowrap" @click="openClientArchive">· 查看档案 ›</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              :disabled="updatingStatus"
              class="shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[11.5px] font-semibold pressable inline-flex items-center gap-1 disabled:opacity-80"
              :class="[statusMeta(order.status, order.balanceDue).bgClass, statusMeta(order.status, order.balanceDue).textClass]"
              @click="showStatusSheet = true"
            >
              <Loader2 v-if="updatingStatus" class="w-3 h-3 animate-spin shrink-0" />
              <span>{{ updatingStatus ? '同步中...' : statusMeta(order.status, order.balanceDue).label }}</span>
              <ChevronDown v-if="!updatingStatus" class="w-3 h-3 opacity-75 shrink-0" />
            </button>
          </div>

          <div class="relative z-10 mt-3.5 text-[13px] text-ink-secondary tabular-nums flex items-center gap-2">
            <IconTabCalendar :size="16" class="text-brand" />
            <span>
              {{ order.serviceDate }}{{ order.endDate ? ` 至 ${order.endDate}` : '' }} · {{ order.startTime }} - {{ order.endTime }}
            </span>
          </div>

          <!-- Connected 3-Node Morning Prep Countdown -->
          <div class="relative z-10 mt-4 rounded-[20px] bg-white p-4 border border-brand/10 shadow-sm">
            <div class="flex items-center justify-between text-[11px] text-brand-deep font-medium mb-3">
              <span class="flex items-center gap-1">
                <IconTabItinerary :size="14" class="text-brand" />
                晨光出妆倒推时刻表
              </span>
              <span class="tabular-nums text-ink-muted">预留车程 {{ order.commuteMinutes }} 分钟</span>
            </div>

            <div class="relative grid grid-cols-3 gap-2 text-center">
              <div
                class="absolute top-3.5 left-[18%] right-[18%] h-[2px] pointer-events-none"
                :style="ui.themeConfig.timelineGrad"
              />

              <div class="relative z-10 flex flex-col items-center">
                <span
                  class="w-7 h-7 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center mb-1.5 border-2 shadow-sm"
                  :class="ui.isDarkSurface ? 'border-[#222634]' : 'border-white'"
                >
                  <IconRestMoon :size="14" />
                </span>
                <div class="text-[15px] font-semibold text-ink tabular-nums">{{ wakeUpTime }}</div>
                <div class="text-[11px] text-ink-muted">建议起床</div>
              </div>

              <div class="relative z-10 flex flex-col items-center">
                <span
                  class="w-7 h-7 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center mb-1.5 border-2 shadow-sm"
                  :class="ui.isDarkSurface ? 'border-[#222634]' : 'border-white'"
                >
                  <IconPearlPin :size="14" />
                </span>
                <div class="text-[15px] font-semibold text-ink tabular-nums">{{ leaveTime }}</div>
                <div class="text-[11px] text-ink-muted">最晚出门</div>
              </div>

              <div class="relative z-10 flex flex-col items-center">
                <span
                  class="w-7 h-7 rounded-full btn-rose text-white flex items-center justify-center mb-1.5 border-2 shadow-sm"
                  :class="ui.isDarkSurface ? 'border-[#222634]' : 'border-white'"
                >
                  <IconLipstick :size="14" />
                </span>
                <div class="text-[15px] font-semibold text-brand-deep tabular-nums">{{ order.startTime }}</div>
                <div class="text-[11px] text-ink-muted">准时到场</div>
              </div>
            </div>
          </div>

          <!-- One-Tap Navigation, Copy Address, Call & WeChat Next-Day Bridal Reminder -->
          <div class="relative z-10 grid grid-cols-2 gap-2.5 mt-4">
            <div class="flex items-center gap-1.5 min-w-0">
              <a
                :href="mapUrl || undefined"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-unified btn-glass text-[13px] px-3 flex-1 min-w-0"
                :class="!mapUrl ? 'opacity-50 pointer-events-none' : ''"
              >
                <IconPearlPin :size="15" class="text-brand shrink-0" />
                <span class="truncate">{{ order.location || '待填地点' }}</span>
              </a>
              <button
                v-if="order.location"
                type="button"
                class="ios27-icon-btn !w-[38px] !h-[40px] shrink-0"
                aria-label="复制地址"
                @click="copyLocation"
              >
                <Copy class="w-3.5 h-3.5" />
              </button>
            </div>
            <a
              :href="safeTelHref(order.clientPhone)"
              class="btn-unified btn-glass text-[13px] px-3"
              :class="!safeTelHref(order.clientPhone) ? 'opacity-50 pointer-events-none' : ''"
            >
              <Phone class="w-4 h-4 text-brand shrink-0" />
              <span class="tabular-nums truncate">{{ order.clientPhone || '未留电话' }}</span>
            </a>
          </div>

          <!-- Quick Actions: WeChat Scripts Library + Bride's Live Exclusive Portal Link + Before/After Card -->
          <div class="relative z-10 mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              class="btn-unified bg-brand-soft/90 text-brand-deep border border-brand/20 text-[12.5px] !h-[38px] !px-2.5 whitespace-nowrap"
              @click="showScriptsModal = true"
            >
              <MessageCircleHeart class="w-4 h-4 shrink-0" />
              <span>微信话术库</span>
            </button>
            <div class="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                class="btn-unified bg-brand-soft/90 text-brand-deep border border-brand/20 text-[12.5px] !h-[38px] !px-2.5 flex-1 min-w-0 whitespace-nowrap"
                :disabled="!bridalPortalUrl"
                @click="copyBridalPortalLink"
              >
                <Link2 class="w-3.5 h-3.5 shrink-0" />
                <span class="truncate">新娘追踪页</span>
              </button>
              <a
                v-if="bridalPortalUrl"
                :href="bridalPortalUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="ios27-icon-btn !w-[36px] !h-[38px] shrink-0"
                aria-label="预览新娘追踪页"
              >
                <ExternalLink class="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <button
            type="button"
            class="relative z-10 mt-2 w-full btn-unified bg-brand-soft/65 text-brand-deep border border-brand/16 text-[12px] !h-[36px] whitespace-nowrap"
            @click="showBeforeAfter = true"
          >
            <Sparkles class="w-3.5 h-3.5 shrink-0" />
            <span>制作妆前 / 完妆滑动对比晒单图</span>
          </button>

          <div
            v-if="isAutoSettled"
            class="relative z-10 mt-2.5 px-3 py-1.5 rounded-xl text-[11px] text-status-locked-text bg-status-locked-bg/85 flex items-center justify-between gap-2"
          >
            <span>✓ 行程结束后已自动按结算完成入账</span>
            <button
              type="button"
              class="shrink-0 whitespace-nowrap font-semibold underline underline-offset-2"
              @click="showStatusSheet = true"
            >
              手动修改
            </button>
          </div>
        </section>

        <!-- Fee Breakdown with Soft Pale-Blush Ratio Bar -->
        <section class="card-soft p-5 space-y-2.5 text-[14px] tabular-nums stagger-item" style="--stagger: 1">
          <div class="flex items-center justify-between mb-1">
            <h3 class="text-[15px] font-semibold text-ink">费用与尾款进度</h3>
            <span class="text-[11px] text-brand-deep font-medium">已收 {{ paidRatio }}%</span>
          </div>

          <div class="h-2 rounded-full bg-brand-soft overflow-hidden mb-3">
            <div
              class="h-full rounded-full transition-transform duration-500 ease-ios origin-left"
              :style="{
                background: ui.themeConfig.progressGrad,
                transform: `scaleX(${paidRatio / 100})`,
              }"
            />
          </div>

          <div class="flex justify-between">
            <span class="text-ink-secondary">套餐基础价</span>
            <span class="text-ink">{{ ui.formatMoney(order.basePrice) }}</span>
          </div>
          <div v-for="extra in order.extraItems" :key="extra.id || extra.name" class="flex justify-between text-[13px]">
            <span class="text-ink-secondary">{{ extra.name }} × {{ extra.quantity }}</span>
            <span class="text-ink">{{ ui.formatMoney(extra.subtotal) }}</span>
          </div>
          <div v-if="order.discount > 0" class="flex justify-between text-[13px]">
            <span class="text-ink-secondary">心意减免</span>
            <span class="text-status-locked-text">-{{ ui.formatMoney(order.discount) }}</span>
          </div>
          <div
            class="pt-2.5 mt-2 flex justify-between font-semibold"
            :style="{ borderTop: ui.themeConfig.dashedBorder }"
          >
            <span class="text-ink">订单总额</span>
            <span class="text-ink text-[17px]">{{ ui.formatMoney(order.totalAmount) }}</span>
          </div>
          <div class="flex justify-between text-[13px]">
            <span class="text-ink-secondary">已收定金/款项</span>
            <span class="text-status-locked-text font-semibold">{{ ui.formatMoney(order.depositPaid) }}</span>
          </div>
          <div class="flex justify-between text-[13px]">
            <span class="text-ink-secondary">待收尾款</span>
            <span :class="order.balanceDue > 0 ? 'text-status-danger-text font-semibold' : 'text-ink-muted'">
              {{ ui.formatMoney(order.balanceDue) }}
            </span>
          </div>
          <div v-if="order.assistantName || order.assistantFee > 0" class="flex justify-between text-[12px] text-ink-muted pt-1">
            <span>跟妆助理：{{ order.assistantName || '未命名' }}</span>
            <span>助理费 {{ ui.formatMoney(order.assistantFee) }}</span>
          </div>

          <!-- Recorded Payments History (Closed-Loop View & Delete) -->
          <div
            v-if="order.payments && order.payments.length > 0"
            class="pt-3 mt-2 space-y-1.5"
            :style="{ borderTop: ui.themeConfig.dashedBorder }"
          >
            <div class="flex items-center justify-between text-[11.5px] text-ink-muted mb-1">
              <span class="font-medium">收款记录明细（{{ order.payments.length }} 笔）</span>
              <button
                v-if="order.balanceDue > 0"
                type="button"
                class="text-brand-deep font-semibold pressable"
                @click="openPaymentSheet"
              >
                + 记一笔
              </button>
            </div>
            <div
              v-for="p in order.payments"
              :key="p.id"
              class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas/80 text-[12px]"
            >
              <div class="min-w-0">
                <div class="text-ink font-medium truncate">
                  {{ paymentTypeLabel(p.type) }} · {{ paymentChannelLabel(p.channel) }}
                  <span v-if="p.note" class="text-ink-muted font-normal">({{ p.note }})</span>
                </div>
                <div class="text-[10.5px] text-ink-muted tabular-nums">{{ formatPayTime(p.paidAt) }}</div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="font-semibold text-status-locked-text tabular-nums">+{{ ui.formatMoney(p.amount) }}</span>
                <button
                  type="button"
                  class="w-6 h-6 rounded-full bg-status-danger-bg/80 text-status-danger-text flex items-center justify-center pressable"
                  aria-label="删除收款记录"
                  @click="deletePaymentRecord(p)"
                >
                  <Trash2 class="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Skin & Styling Inspiration Notes -->
        <section
          v-if="order.skinType || order.allergyNote || order.notes || order.referenceImages.length"
          class="card-soft p-5 space-y-3 stagger-item"
          style="--stagger: 2"
        >
          <h3 class="text-[15px] font-semibold text-ink">肤质档案与造型灵感</h3>
          <div v-if="order.skinType" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-champagne-soft text-[12px] text-champagne font-medium">
            <span>肤质：{{ order.skinType }}</span>
          </div>
          <div v-if="order.allergyNote" class="text-[13px] text-status-danger-text bg-status-danger-bg px-3.5 py-2.5 rounded-2xl">
            禁忌提醒：{{ order.allergyNote }}
          </div>
          <p v-if="order.notes" class="text-[13px] text-ink-secondary leading-relaxed whitespace-pre-line bg-canvas p-3.5 rounded-2xl">
            {{ order.notes }}
          </p>
          <div v-if="order.referenceImages.length" class="grid grid-cols-3 gap-2 pt-1">
            <img
              v-for="(img, idx) in order.referenceImages"
              :key="img"
              :src="img"
              alt="参考图"
              class="aspect-square rounded-2xl object-cover cursor-pointer pressable shadow-sm"
              @click="previewImages(idx)"
            />
          </div>
        </section>

        <!-- Interactive Vanity Packing Checklist -->
        <section class="card-soft p-5 stagger-item" style="--stagger: 3">
          <div class="flex items-center justify-between mb-2">
            <div class="flex items-center gap-1.5">
              <IconCosmeticCase :size="17" class="text-brand" />
              <h3 class="text-[15px] font-semibold text-ink">化妆箱清点清单</h3>
            </div>
            <span class="text-[12px] text-brand-deep tabular-nums font-semibold">
              {{ checkedCount }} / {{ order.checklist.length }}
            </span>
          </div>

          <div class="h-1.5 rounded-full bg-brand-soft overflow-hidden mb-3.5">
            <div
              class="h-full rounded-full btn-rose transition-transform duration-300 ease-ios origin-left"
              :style="{ transform: `scaleX(${order.checklist.length ? checkedCount / order.checklist.length : 0})` }"
            />
          </div>

          <div
            v-if="order.checklist.length > 0 && checkedCount === order.checklist.length"
            class="mb-3 px-3.5 py-2 rounded-2xl bg-brand-soft text-brand-deep text-[12px] font-medium spring-pop"
          >
            化妆箱已全部清点完毕，祝今日妆效惊艳全场！
          </div>

          <div class="space-y-2">
            <button
              v-for="item in order.checklist"
              :key="item.id"
              type="button"
              class="pressable w-full flex items-center gap-3 p-3 rounded-2xl transition-colors text-left"
              :class="item.checked ? 'bg-brand-soft/45' : 'bg-canvas'"
              @click="toggleChecklist(item)"
            >
              <div
                class="w-5 h-5 rounded-full flex items-center justify-center transition-all shrink-0"
                :class="item.checked ? 'btn-rose text-white spring-pop' : 'bg-white border border-brand/25'"
              >
                <Check v-if="item.checked" class="w-3.5 h-3.5" :stroke-width="2.6" />
              </div>
              <span
                class="text-[14px] transition-colors"
                :class="item.checked ? 'line-through text-ink-muted' : 'text-ink'"
              >
                {{ item.label }}
              </span>
            </button>
          </div>
        </section>
        </div>
      </div>
    </div>

    <!-- Docked Bottom Action Bar (Clean White Icon Buttons + Primary CTA, no glass tray) -->
    <div v-if="order" class="dock-glass-bar px-4 pt-2.5">
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="生成预约确认函"
          @click="showConfirmPoster = true"
        >
          <IconPosterCard :size="17" />
        </button>
        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="写入苹果日历"
          @click="exportIcs"
        >
          <IconCalendarSync :size="17" />
        </button>
        <button
          type="button"
          :disabled="order.balanceDue <= 0 || order.status === 'CANCELLED'"
          class="btn-unified flex-1 tabular-nums"
          :class="
            order.balanceDue > 0 && order.status !== 'CANCELLED'
              ? 'btn-rose text-white'
              : 'btn-glass text-status-locked-text'
          "
          @click="openPaymentSheet"
        >
          {{
            order.status === 'CANCELLED'
              ? '订单已取消'
              : order.balanceDue > 0
                ? `登记收款 (${ui.formatMoney(order.balanceDue)})`
                : '✓ 款项已结清'
          }}
        </button>
      </div>
    </div>

    <!-- Quick Payment Sheet (Supports Partial or Full Settlement + Payment Channel) -->
    <van-popup
      v-model:show="showPaymentSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div v-if="order" class="p-5 pb-safe-sheet space-y-4">
        <div class="sheet-grabber" />
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">登记收款 / 结清尾款</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5 tabular-nums">
              当前待收尾款 {{ ui.formatMoney(order.balanceDue) }}，支持全额或分次收款
            </p>
          </div>
          <button type="button" class="icon-btn-white" @click="showPaymentSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="pt in paymentTypeOptions"
            :key="pt.value"
            type="button"
            class="h-9 rounded-2xl text-[13px] font-medium pressable"
            :class="payForm.type === pt.value ? 'bg-brand text-white' : 'bg-brand-soft/75 text-ink-secondary'"
            @click="payForm.type = pt.value"
          >
            {{ pt.label }}
          </button>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-[12px] text-ink-secondary font-medium">本次收款金额</label>
            <button
              type="button"
              class="text-[11.5px] text-brand-deep font-semibold pressable"
              @click="payForm.amount = order.balanceDue"
            >
              填入全部尾款 ¥{{ order.balanceDue }}
            </button>
          </div>
          <div class="input-affix-wrap !h-[46px]">
            <span class="input-affix-unit mr-1.5">¥</span>
            <input
              v-model.number="payForm.amount"
              type="number"
              inputmode="decimal"
              placeholder="0"
              class="text-[16px] font-semibold tabular-nums"
            />
          </div>
        </div>

        <div>
          <label class="block text-[12px] text-ink-secondary mb-2 font-medium">收款方式</label>
          <div class="grid grid-cols-4 gap-2">
            <button
              v-for="ch in paymentChannels"
              :key="ch.value"
              type="button"
              class="h-9 rounded-2xl text-[12px] font-medium pressable"
              :class="payForm.channel === ch.value ? 'bg-brand text-white' : 'bg-brand-soft/75 text-ink-secondary'"
              @click="payForm.channel = ch.value"
            >
              {{ ch.label }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">备注（选填）</label>
          <input
            v-model.trim="payForm.note"
            type="text"
            placeholder="如：尾款微信转账、现场现金结算..."
            class="w-full input-silk px-3.5 h-[42px]"
          />
        </div>

        <button
          type="button"
          :disabled="settlingBalance"
          class="btn-unified w-full btn-rose text-white disabled:opacity-60"
          @click="submitPayment"
        >
          {{ settlingBalance ? '正在入账...' : '确认收款入账' }}
        </button>
      </div>
    </van-popup>

    <!-- Order Status Switcher Sheet -->
    <van-popup
      v-model:show="showStatusSheet"
      position="bottom"
      teleport="body"
      round
      :close-on-click-overlay="!updatingStatus"
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div v-if="order" class="p-5 pb-safe-sheet space-y-3">
        <div class="sheet-grabber" />
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <h3 class="text-[16.5px] font-semibold text-ink">修改订单状态</h3>
            <p
              class="text-[11.5px] mt-0.5 flex items-center gap-1.5"
              :class="updatingStatus ? 'text-brand-deep font-medium' : 'text-ink-muted'"
            >
              <Loader2 v-if="updatingStatus" class="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>{{ updatingStatus ? '正在同步订单状态至云端，请稍候...' : '切换状态后将自动同步至档期日历与账本' }}</span>
            </p>
          </div>
          <button
            type="button"
            class="icon-btn-white shrink-0 disabled:opacity-40"
            :disabled="updatingStatus"
            @click="showStatusSheet = false"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
        <div class="space-y-2">
          <button
            v-for="st in orderStatusChoices"
            :key="st.value"
            type="button"
            :disabled="updatingStatus"
            class="w-full px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left pressable border transition-all"
            :class="
              pendingStatus === st.value
                ? 'bg-brand-soft border-brand text-brand-deep font-semibold ring-2 ring-brand/20'
                : order.status === st.value
                  ? 'bg-brand-soft border-brand/35 text-brand-deep font-semibold'
                  : updatingStatus
                    ? 'bg-white border-brand/10 text-ink opacity-50'
                    : 'bg-white border-brand/10 text-ink'
            "
            @click="changeOrderStatus(st.value)"
          >
            <div class="min-w-0 flex-1">
              <div class="text-[14px] flex items-center gap-2">
                <span class="w-2 h-2 rounded-full shrink-0" :class="st.dotClass" />
                <span class="truncate">{{ st.label }}</span>
              </div>
              <div class="text-[11px] text-ink-muted mt-0.5 pl-4">{{ st.desc }}</div>
            </div>
            <span
              v-if="pendingStatus === st.value"
              class="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand text-white text-[11px] font-semibold"
            >
              <Loader2 class="w-3 h-3 animate-spin shrink-0" />
              <span>更新中</span>
            </span>
            <span
              v-else-if="order.status === st.value"
              class="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand/12 text-brand-deep text-[11px] font-semibold"
            >
              <Check class="w-3.5 h-3.5 shrink-0" />
              <span>当前</span>
            </span>
          </button>
        </div>
      </div>
    </van-popup>

    <OrderConfirmPosterModal
      v-model:show="showConfirmPoster"
      :order="order"
      :studio-name="auth.user?.studioName || '嘻嘻化妆室'"
      :notice-template="auth.user?.noticeTemplate || ''"
    />
    <OrderReceiptModal
      v-if="order"
      v-model:show="showReceiptModal"
      :order="order"
      :studio-name="auth.user?.studioName || '嘻嘻化妆室'"
      :notice-template="auth.user?.noticeTemplate || ''"
    />
    <WechatScriptsModal
      v-model:show="showScriptsModal"
      :order="order"
      :portal-url="bridalPortalUrl"
    />
    <BeforeAfterModal
      v-model:show="showBeforeAfter"
      :initial-title="order ? `${order.clientName} · ${order.serviceType}` : ''"
      :order-photos="order?.referenceImages || []"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { triggerMicroCelebration } from '@/utils/celebration';
import { useRoute, useRouter } from 'vue-router';
import { showConfirmDialog, showImagePreview, showToast } from 'vant';
import { ChevronDown, ChevronLeft, Copy, ExternalLink, FileImage, Link2, Loader2, MessageCircleHeart, Pencil, Phone, Check, Sparkles, Trash2, X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';
import { useDataSyncStore } from '@/stores/dataSync';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { copyToClipboard } from '@/utils/clipboard';
import { safeTelHref } from '@/utils/safeUrl';
import { hapticLight, hapticSuccess } from '@/utils/haptics';
import {
  downloadSingleOrderIcs,
  getRelativeDayLabel,
  serviceCategoryVisual,
  statusMeta,
  subtractMinutes,
} from '@/utils/format';
import {
  IconCalendarSync,
  IconCosmeticCase,
  IconLipstick,
  IconPearlPin,
  IconPosterCard,
  IconRestMoon,
  IconTabCalendar,
  IconTabItinerary,
} from '@/components/icons/BeautyIcons';
import OrderConfirmPosterModal from '@/components/OrderConfirmPosterModal.vue';
import OrderReceiptModal from '@/components/OrderReceiptModal.vue';
import WechatScriptsModal from '@/components/WechatScriptsModal.vue';
import BeforeAfterModal from '@/components/BeforeAfterModal.vue';
import type { ChecklistItem, Order } from '@/types';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();
const dataSync = useDataSyncStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

const order = ref<Order | null>(null);
const loading = ref(true);
const showConfirmPoster = ref(false);
const showReceiptModal = ref(false);
const showScriptsModal = ref(false);
const showBeforeAfter = ref(false);
const showPaymentSheet = ref(false);
const showStatusSheet = ref(false);
const settlingBalance = ref(false);
const updatingStatus = ref(false);
const pendingStatus = ref<string | null>(null);
let detailReqSeq = 0;
let checklistSyncPromise: Promise<void> = Promise.resolve();

const paymentTypeOptions = [
  { value: 'BALANCE', label: '收尾款' },
  { value: 'DEPOSIT', label: '收定金' },
] as const;

const paymentChannels = [
  { value: 'WECHAT', label: '微信' },
  { value: 'ALIPAY', label: '支付宝' },
  { value: 'BANK', label: '银行卡' },
  { value: 'CASH', label: '现金' },
] as const;

const orderStatusChoices = [
  { value: 'RESERVED', label: '待确认 / 待付定金', desc: '暂定意向档期，待新娘支付定金', dotClass: 'bg-status-reserved-text' },
  { value: 'LOCKED', label: '已锁档', desc: '定金已收，档期已专属锁定', dotClass: 'bg-brand' },
  { value: 'COMPLETED', label: '已完工', desc: '妆造服务已完成（仍有尾款时标为待收尾款）', dotClass: 'bg-status-danger-text' },
  { value: 'SETTLED', label: '已结清', desc: '全部款项均已收齐，订单圆满完结', dotClass: 'bg-status-locked-text' },
  { value: 'CANCELLED', label: '已取消', desc: '释放当日档期，不计入账本营收', dotClass: 'bg-ink-muted' },
] as const;

const payForm = reactive({
  amount: 0,
  type: 'BALANCE' as 'BALANCE' | 'DEPOSIT',
  channel: 'WECHAT' as 'WECHAT' | 'ALIPAY' | 'BANK' | 'CASH',
  note: '',
});

function paymentTypeLabel(t: string) {
  if (t === 'DEPOSIT') return '定金';
  if (t === 'BALANCE') return '尾款';
  return '其他收款';
}

function paymentChannelLabel(c: string) {
  if (c === 'WECHAT') return '微信';
  if (c === 'ALIPAY') return '支付宝';
  if (c === 'BANK') return '银行卡';
  if (c === 'CASH') return '现金';
  return c || '微信';
}

function formatPayTime(dt: string) {
  return dt ? dayjs(dt).format('YYYY-MM-DD HH:mm') : '';
}

async function fetchOrderDetail(orderId: string) {
  const seq = ++detailReqSeq;
  loading.value = true;
  try {
    const { data } = await http.get(`/orders/${orderId}`);
    if (seq !== detailReqSeq) return;
    order.value = data.order;
  } catch {
    if (seq === detailReqSeq) showToast('加载订单失败');
  } finally {
    if (seq === detailReqSeq) loading.value = false;
  }
}

onMounted(() => {
  void fetchOrderDetail(String(route.params.id));
});

watch(
  () => route.params.id,
  (nextId, prevId) => {
    if (nextId && nextId !== prevId) {
      void fetchOrderDetail(String(nextId));
    }
  }
);

const leaveTime = computed(() =>
  order.value ? subtractMinutes(order.value.startTime, (order.value.commuteMinutes ?? 45) + 15) : '--:--'
);
const wakeUpTime = computed(() =>
  order.value ? subtractMinutes(order.value.startTime, (order.value.commuteMinutes ?? 45) + 60) : '--:--'
);
const mapUrl = computed(() =>
  order.value?.location
    ? `https://uri.amap.com/search?keyword=${encodeURIComponent(order.value.location)}`
    : ''
);
const checkedCount = computed(() => order.value?.checklist.filter((c) => c.checked).length || 0);

const paidRatio = computed(() => {
  if (!order.value || order.value.totalAmount <= 0) return 100;
  return Math.min(100, Math.round((order.value.depositPaid / order.value.totalAmount) * 100));
});

const bridalPortalUrl = computed(() => {
  const token = order.value?.portalToken;
  if (!token) return '';
  const prefix = import.meta.env.VITE_HASH_ROUTER === 'true' ? '/#/b/' : '/b/';
  return `${window.location.origin}${prefix}${token}`;
});

const isAutoSettled = computed(() =>
  Boolean(
    order.value?.status === 'SETTLED' &&
      order.value?.payments?.some((p) => p.note === '行程结束自动结算')
  )
);

async function copyBridalPortalLink() {
  if (!bridalPortalUrl.value) return showToast('正在生成专属追踪链接，请稍后再试');
  await copyToClipboard(
    bridalPortalUrl.value,
    '已复制新娘专属追踪页链接，直接发微信即可实时查看 ✨'
  );
}

function previewImages(startPosition: number) {
  if (!order.value?.referenceImages.length) return;
  showImagePreview({ images: order.value.referenceImages, startPosition });
}

function toggleChecklist(item: ChecklistItem) {
  if (!order.value) return;
  hapticLight();
  item.checked = !item.checked;
  const allDone = order.value.checklist.length > 0 && order.value.checklist.every((c) => c.checked);
  if (item.checked && allDone) {
    hapticSuccess();
    triggerMicroCelebration(ui.themeConfig.swatches);
  }
  const orderId = order.value.id;
  const snapshot = order.value.checklist.map((c) => ({ ...c }));
  checklistSyncPromise = checklistSyncPromise.then(async () => {
    try {
      await http.patch(`/orders/${orderId}/checklist`, { checklist: snapshot });
    } catch {
      showToast('同步清单失败');
    }
  });
}

function openPaymentSheet() {
  if (!order.value || order.value.balanceDue <= 0 || order.value.status === 'CANCELLED') return;
  payForm.amount = Number(order.value.balanceDue || 0);
  payForm.type = order.value.depositPaid > 0 ? 'BALANCE' : 'DEPOSIT';
  payForm.channel = 'WECHAT';
  payForm.note = '';
  showPaymentSheet.value = true;
}

async function submitPayment() {
  if (!order.value || settlingBalance.value) return;
  const amt = Number(payForm.amount);
  if (!Number.isFinite(amt) || amt <= 0) {
    showToast('请输入大于 0 的收款金额');
    return;
  }
  if (amt > Number(order.value.balanceDue || 0) + 0.01) {
    showToast(`收款金额不能超过待收尾款 ¥${order.value.balanceDue}`);
    return;
  }
  const orderId = order.value.id;
  settlingBalance.value = true;
  try {
    const { data } = await http.post(`/orders/${orderId}/payments`, {
      amount: amt,
      type: payForm.type,
      channel: payForm.channel,
      note: payForm.note || (amt >= order.value.balanceDue ? '详情页结清尾款' : '详情页登记收款'),
    });
    if (data?.order && order.value) {
      order.value = { ...order.value, ...data.order };
      void fetchOrderDetail(orderId);
    }
    showPaymentSheet.value = false;
    hapticSuccess();
    triggerMicroCelebration(ui.themeConfig.swatches);
    dataSync.bump('orders', 'finance');
    showToast(amt >= Number(order.value?.balanceDue || 0) ? '收款已入账 ✨' : '部分收款已入账 ✨');
  } catch (err: any) {
    showToast(err?.response?.data?.error || '登记收款失败');
  } finally {
    settlingBalance.value = false;
  }
}

async function deletePaymentRecord(p: any) {
  if (!order.value) return;
  try {
    await showConfirmDialog({
      title: '删除收款记录',
      message: `确认删除这笔 ¥${p.amount} 的收款记录吗？删除后将自动重算订单待收尾款。`,
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/orders/${order.value.id}/payments/${p.id}`);
    dataSync.bump('orders', 'finance');
    showToast('收款记录已删除');
    await fetchOrderDetail(order.value.id);
  } catch {
    // cancelled
  }
}

async function changeOrderStatus(nextStatus: string, force = false) {
  if (!order.value || updatingStatus.value) return;
  if (order.value.status === nextStatus) {
    showStatusSheet.value = false;
    return;
  }
  hapticLight();
  updatingStatus.value = true;
  pendingStatus.value = nextStatus;
  try {
    const { data } = await http.put(`/orders/${order.value.id}`, {
      status: nextStatus,
      ...(force ? { force: true } : {}),
    });
    if (data?.order) {
      order.value = { ...order.value, ...data.order };
    } else if (order.value) {
      order.value.status = nextStatus as any;
    }
    const updatedOrder = order.value;
    hapticSuccess();
    dataSync.bump('orders', 'finance');
    showStatusSheet.value = false;
    if (updatedOrder) {
      showToast(`状态已更新为「${statusMeta(updatedOrder.status, updatedOrder.balanceDue).label}」`);
    } else {
      showToast('状态已更新');
    }
  } catch (err: any) {
    if (!force && err?.response?.status === 409 && err?.response?.data?.code === 'SCHEDULE_CONFLICT') {
      updatingStatus.value = false;
      pendingStatus.value = null;
      try {
        await showConfirmDialog({
          title: '检测到档期重叠',
          message: '恢复此订单将与当日其他档期时间紧凑或重叠，确认仍要恢复吗？',
          confirmButtonText: '仍要恢复',
          confirmButtonColor: ui.themeConfig.switchActiveColor,
        });
        await changeOrderStatus(nextStatus, true);
        return;
      } catch {
        return;
      }
    }
    showToast(err?.response?.data?.error || '修改状态失败，请重试');
  } finally {
    updatingStatus.value = false;
    pendingStatus.value = null;
  }
}

async function copyLocation() {
  if (!order.value?.location) return;
  await copyToClipboard(order.value.location, '已复制出妆地点');
}

function openClientArchive() {
  if (order.value?.clientId) {
    router.push(`/clients/${order.value.clientId}`);
  }
}

async function copyWechatReminder() {
  if (!order.value) return;
  const o = order.value;
  const studio = auth.user?.studioName || '晴记化妆室';
  const lines = [
    `亲爱的 ${o.clientName}，${studio} 温馨提醒您 ✨`,
    `📅 日期：${o.serviceDate}${o.endDate ? ` 至 ${o.endDate}` : ''}`,
    `⏰ 到场时间：${o.startTime}（结束约 ${o.endTime}）`,
    `💄 服务项目：${o.serviceType || o.title}`,
  ];
  if (o.location) lines.push(`📍 出妆地点：${o.location}`);
  if (o.balanceDue > 0) {
    lines.push(`💰 温馨提示：本次尚有尾款 ¥${Number(o.balanceDue).toLocaleString('zh-CN')}，可于当日妆造完成后结算~`);
  }
  const tpl = (auth.user?.noticeTemplate || '').trim();
  if (tpl) {
    lines.push('', '📋 妆前小贴士：', tpl);
  }
  lines.push(
    '',
    ui.isCny
      ? '祝您新春大吉、红红火火，期待为您打造最惊艳的妆容 🧧✨'
      : ui.isChristmas
        ? '祝您圣诞快乐，期待为您打造最闪耀的妆容 🎄✨'
        : '期待相见，祝您拥有最闪耀的一天 ✨'
  );
  await copyToClipboard(lines.join('\n'), '已复制温馨提醒文案，可直接发微信 💬');
}

function exportIcs() {
  if (!order.value) return;
  downloadSingleOrderIcs(order.value);
  showToast('已生成苹果日历提醒');
}
</script>
