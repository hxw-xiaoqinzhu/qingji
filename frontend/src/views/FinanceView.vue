<template>
  <div class="h-full flex flex-col overflow-hidden">
    <!-- Adaptive Top Header: Transparent at rest -> Smoothly fades to UI Pink on scroll -->
    <header class="nav-adaptive px-4 pb-2.5 flex items-center justify-between" :style="headerStyle">
      <!-- iOS 27 Liquid Glass Left/Right Month or Year Switcher -->
      <MonthGlassSwitcher
        :year="year"
        :month="month"
        :year-only="mode === 'all'"
        :show-reset="mode === 'all' ? year !== dayjs().year() : (month !== dayjs().month() + 1 || year !== dayjs().year())"
        @change="onMonthStep"
        @reset="jumpToCurrentMonth"
      />

      <!-- Clean 34x34px Pure White Icon Buttons (No glass background tray) -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="年度成就手账海报"
          @click="showAnnualRecap = true"
        >
          <Sparkles class="w-[16px] h-[16px] text-brand" />
        </button>

        <button
          type="button"
          class="ios27-icon-btn"
          :class="{ 'is-active': ui.privacyMode }"
          :aria-label="ui.privacyMode ? '显示金额' : '隐藏金额'"
          @click="ui.togglePrivacy()"
        >
          <IconLashEyeClosed v-if="ui.privacyMode" :size="17" />
          <IconLashEyeOpen v-else :size="17" />
        </button>

        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="导出月度账单"
          @click="exportCsv"
        >
          <IconExportBill :size="17" />
        </button>

        <button
          type="button"
          class="ios27-icon-btn"
          aria-label="记一笔支出"
          @click="openNewExpenseModal"
        >
          <IconPlusAction :size="17" />
        </button>
      </div>
    </header>

    <!-- Scrollable Finance Body -->
    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-6" @scroll.passive="onPaneScroll">
      <!-- Shadowless Flat Mode Switch Capsule -->
      <div class="flex items-center justify-between mb-3">
        <span
          class="text-[14px] font-semibold"
          :class="ui.isCny ? 'cny-on-red-title' : 'text-ink'"
        >
          {{ mode === 'all' ? '年账本统计' : '月账本统计' }}
        </span>
        <div
          class="relative inline-grid grid-cols-3 bg-white/85 p-0.5 rounded-full text-[11px] font-medium"
          :class="{ 'cny-cream-pill': ui.isCny }"
        >
          <span
            aria-hidden="true"
            class="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-brand transition-transform duration-200 ease-ios"
            :style="{ transform: `translate3d(${modeIndex * 100}%, 0, 0)` }"
          />
          <button
            type="button"
            class="relative z-10 px-2.5 py-1 rounded-full transition-colors text-center"
            :class="mode === 'all' ? 'text-white' : 'text-ink-secondary'"
            @click="switchMode('all')"
          >
            全部
          </button>
          <button
            type="button"
            class="relative z-10 px-2.5 py-1 rounded-full transition-colors text-center"
            :class="mode === 'service_date' ? 'text-white' : 'text-ink-secondary'"
            @click="switchMode('service_date')"
          >
            总营收
          </button>
          <button
            type="button"
            class="relative z-10 px-2.5 py-1 rounded-full transition-colors text-center"
            :class="mode === 'cash_date' ? 'text-white' : 'text-ink-secondary'"
            @click="switchMode('cash_date')"
          >
            实际收款
          </button>
        </div>
      </div>

      <!-- In-Flow 1:1 Height-Reserved Skeleton (Hides cleanly when loaded) -->
      <div v-if="loading" class="space-y-4">
        <div class="card-velvet p-5">
          <div class="flex items-center justify-between h-[20px]">
            <div class="skeleton-box h-3.5 w-28 rounded-full" />
            <div class="skeleton-box h-5 w-16 rounded-full" />
          </div>
          <div class="mt-2.5 h-[34px] flex items-center">
            <div class="skeleton-box h-8 w-40 rounded-xl" />
          </div>
          <div class="grid grid-cols-3 mt-5 py-3.5 px-2 rounded-2xl bg-[#FAF2F5]/85 h-[68px] items-center divide-x divide-[#EAD8DE]/70">
            <div class="flex flex-col items-center justify-center space-y-1.5">
              <div class="skeleton-box h-2.5 w-10 rounded-full" />
              <div class="skeleton-box h-4 w-14 rounded-lg" />
            </div>
            <div class="flex flex-col items-center justify-center space-y-1.5">
              <div class="skeleton-box h-2.5 w-12 rounded-full" />
              <div class="skeleton-box h-4 w-14 rounded-lg" />
            </div>
            <div class="flex flex-col items-center justify-center space-y-1.5">
              <div class="skeleton-box h-2.5 w-10 rounded-full" />
              <div class="skeleton-box h-4 w-14 rounded-lg" />
            </div>
          </div>
        </div>
        <div class="card-soft p-5 space-y-2">
          <div class="flex items-center justify-between h-[36px]">
            <div class="space-y-1.5">
              <div class="skeleton-box h-4 w-28 rounded-lg" />
              <div class="skeleton-box h-2.5 w-36 rounded-full" />
            </div>
            <div class="skeleton-box h-6 w-16 rounded-full" />
          </div>
          <div class="skeleton-box h-44 w-full rounded-2xl" />
        </div>
        <div class="card-soft p-5 space-y-3">
          <div class="skeleton-box h-4 w-24 rounded-lg" />
          <div class="skeleton-box h-40 w-full rounded-2xl" />
          <div class="skeleton-box h-10 w-full rounded-2xl" />
          <div class="skeleton-box h-10 w-full rounded-2xl" />
        </div>
        <div class="card-soft p-5 space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="skeleton-box h-4 w-24 rounded-lg" />
            <div class="skeleton-box h-3 w-20 rounded-full" />
          </div>
          <div class="skeleton-box h-[58px] w-full rounded-2xl" />
          <div class="skeleton-box h-[58px] w-full rounded-2xl" />
        </div>
      </div>

      <div v-else-if="stats" class="space-y-4">
        <!-- Pale Silk-Blush Revenue Overview Card (Turns Midnight Christmas Luxury Gift Showcase in Christmas theme) -->
        <section class="card-velvet p-5 stagger-item">
          <template v-if="ui.isChristmas">
            <img
              src="/themes/christmas/night-gifts-hero.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-75 z-0"
            />
            <div
              class="pointer-events-none absolute inset-0 z-0"
              style="background: linear-gradient(96deg, rgba(20, 24, 36, 0.96) 0%, rgba(20, 24, 36, 0.86) 54%, rgba(20, 24, 36, 0.25) 100%);"
            />
          </template>
          <template v-else-if="ui.isSakura">
            <img
              src="/themes/sakura/card-profile.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95 z-0"
            />
          </template>
          <template v-else-if="ui.isStarlight">
            <img
              src="/themes/starlight/card-profile.jpg?v=2"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92 z-0"
            />
          </template>
          <template v-else-if="ui.isCny">
            <img
              src="/themes/cny/card-finance.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95 z-0"
            />
          </template>
          <div class="relative z-10">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5 text-[12px] text-ink-secondary">
                <IconTabLedger :size="15" class="text-brand" />
                <span>
                  {{
                    mode === 'all'
                      ? `${year === dayjs().year() ? '今年' : `${year}年`}妆造总营收`
                      : mode === 'service_date'
                        ? '本月妆造总营收'
                        : '本月实际收款总额'
                  }}
                </span>
              </div>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  class="px-2.5 py-0.5 rounded-full bg-white/85 border border-brand/20 text-[11px] text-brand-deep font-medium pressable"
                  @click="showAnnualRecap = true"
                >
                  {{ ui.isCny ? '🧧' : ui.isChristmas ? '🎄' : '✨' }} {{ year }}年度复盘
                </button>
                <span class="px-2.5 py-0.5 rounded-full bg-brand-soft text-[11px] text-brand-deep font-medium tabular-nums">
                  共 {{ stats.summary.orderCount }} 单
                </span>
              </div>
            </div>

            <div class="mt-2.5 flex items-baseline gap-1 tabular-nums">
              <span class="text-[18px] text-ink-secondary font-medium">¥</span>
              <span class="text-[34px] font-semibold tracking-tight text-ink leading-none">
                {{ ui.privacyMode ? '****' : animatedRevenue.toLocaleString('zh-CN') }}
              </span>
            </div>

            <div
              class="grid grid-cols-3 mt-5 py-3.5 px-2 rounded-2xl tabular-nums divide-x"
              :class="ui.isCny ? 'bg-[#FFF9EE]/82 border border-[#EAB552]/40 divide-[#EAB552]/35' : 'bg-[#FAF2F5]/85 divide-[#EAD8DE]/70'"
            >
              <div class="flex flex-col items-center justify-center text-center px-1 min-w-0">
                <div class="text-[11px] text-ink-muted">已实收</div>
                <div class="text-[15px] font-semibold text-ink mt-1 truncate max-w-full">
                  <RollingNumber :value="stats.summary.receivedAmount" prefix="¥" :masked="ui.privacyMode" />
                </div>
              </div>
              <button
                type="button"
                class="flex flex-col items-center justify-center text-center px-1 min-w-0 pressable"
                @click="router.push('/orders?status=PENDING_BALANCE')"
              >
                <div class="text-[11px] text-ink-muted inline-flex items-center justify-center gap-0.5">
                  <span>待收尾款</span>
                  <ChevronRight class="w-3 h-3" />
                </div>
                <div class="text-[15px] font-semibold text-brand-deep mt-1 truncate max-w-full">
                  <RollingNumber :value="stats.summary.pendingBalance" prefix="¥" :masked="ui.privacyMode" />
                </div>
              </button>
              <div class="flex flex-col items-center justify-center text-center px-1 min-w-0">
                <div class="text-[11px] text-ink-muted">净收益</div>
                <div class="text-[15px] font-semibold text-ink mt-1 truncate max-w-full">
                  <RollingNumber :value="stats.summary.netProfit" prefix="¥" :masked="ui.privacyMode" />
                </div>
              </div>
            </div>

            <!-- Monthly / Annual Revenue Goal Starlight Progress Ring -->
            <IncomeGoalRing
              :current-amount="stats.summary.receivedAmount"
              :is-annual="mode === 'all'"
            />
          </div>
        </section>

        <!-- Pending Assistant Fees Settlement Card -->
        <section v-if="assistantDues.length > 0" class="card-soft p-5 stagger-item" style="--stagger: 1">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h2 class="text-[15px] font-semibold text-ink">待结助理费</h2>
              <p class="text-[11px] text-ink-muted mt-0.5">一键标记结清并自动记入「助理费用」开支</p>
            </div>
            <span class="schedule-alert-chip shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums">
              待结 {{ ui.formatMoney(assistantTotalDue) }}
            </span>
          </div>
          <div class="space-y-2">
            <div
              v-for="item in assistantDues"
              :key="item.id"
              class="flex items-center justify-between gap-2 bg-canvas/85 rounded-2xl px-3.5 py-2.5"
            >
              <div class="min-w-0">
                <div class="text-[13px] font-medium text-ink truncate">
                  {{ item.assistantName || '跟妆助理' }} · {{ item.clientName }}
                </div>
                <div class="text-[11px] text-ink-muted tabular-nums">
                  {{ item.serviceDate }} · {{ ui.formatMoney(item.assistantFee) }}
                </div>
              </div>
              <button
                type="button"
                class="shrink-0 px-3 h-7 rounded-full bg-brand text-white text-[11.5px] font-semibold pressable"
                @click="settleAssistantFee(item)"
              >
                结清入账
              </button>
            </div>
          </div>
        </section>

        <!-- Trend Rose Gradient Bar Chart (Year 12-Month when 'all', otherwise 6-Month) -->
        <section class="card-soft p-5 stagger-item relative overflow-hidden" style="--stagger: 1">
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
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-75"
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
              class="pointer-events-none absolute -top-1 -right-1 w-[74px] opacity-45"
            />
            <img
              src="/themes/cny/cloud-corner.png"
              alt=""
              class="pointer-events-none absolute -bottom-2 -left-2 w-[82px] opacity-35"
            />
          </template>
          <div class="relative z-10 flex items-center justify-between mb-2">
            <div>
              <h2 class="text-[15px] font-semibold text-ink">
                {{
                  mode === 'all'
                    ? year === dayjs().year()
                      ? '今年营收趋势'
                      : `${year}年营收趋势`
                    : mode === 'cash_date'
                      ? '近 6 月实收趋势'
                      : '近 6 月营收趋势'
                }}
              </h2>
              <p v-if="hasTrendData" class="text-[11px] text-ink-muted mt-0.5">轻触柱形查看各月明细数据</p>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-brand-soft text-brand-deep text-[11px] font-semibold tabular-nums">
              {{ mode === 'all' ? '全年' : '本月' }} {{ stats.summary.orderCount }} 单
            </span>
          </div>
          <div v-if="hasTrendData" ref="barChartRef" class="relative z-10 w-full h-44" />
          <div v-else class="relative z-10">
            <CuteEmptyState
              variant="finance"
              :title="mode === 'all' ? '该年暂无营收趋势' : '近 6 月暂无营收趋势'"
              description="记入妆造预约后，这里将自动生成月度营收柱状图"
              compact
            />
          </div>
        </section>

        <!-- Couture Donut Breakdown Chart (Synced to Year or Month & Mode) -->
        <section class="card-soft p-5 stagger-item relative overflow-hidden" style="--stagger: 2">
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
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-75"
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
          <h2 class="relative z-10 text-[15px] font-semibold text-ink mb-2">
            {{ mode === 'cash_date' ? '妆型实收结构' : '妆型收入结构' }}
          </h2>
          <template v-if="stats.breakdown.length > 0">
            <div class="relative z-10 w-full h-40 mb-2">
              <div ref="pieChartRef" class="w-full h-full" />
              <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span class="text-[10px] text-ink-muted">主打妆型</span>
                <span class="text-[14px] font-semibold text-ink tabular-nums mt-0.5">
                  {{ stats.breakdown.length }} 类
                </span>
              </div>
            </div>
            <div class="relative z-10 space-y-2">
              <div
                v-for="(item, idx) in stats.breakdown"
                :key="item.name"
                class="flex items-center justify-between text-[13px] tabular-nums bg-canvas/80 px-3.5 py-2 rounded-2xl"
              >
                <div class="flex items-center gap-2 min-w-0 pr-2">
                  <span
                    class="w-2.5 h-2.5 rounded-full shrink-0"
                    :style="{ backgroundColor: pieColors[idx % pieColors.length] }"
                  />
                  <span class="text-ink font-medium">{{ item.name }}</span>
                </div>
                <span class="font-semibold text-brand-deep shrink-0">{{ ui.formatMoney(item.value) }}</span>
              </div>
            </div>
          </template>
          <div v-else class="relative z-10">
            <CuteEmptyState
              variant="finance"
              :title="mode === 'all' ? '全年暂无妆型收入' : mode === 'cash_date' ? '本月暂无实收款项' : '本月暂无妆型收入'"
              description="记入妆造预约与收款后，这里会自动展示各妆型占比"
              compact
            />
          </div>
        </section>

        <!-- Client Acquisition Channel ROI Leaderboard -->
        <section
          v-if="stats.channelRoi && stats.channelRoi.length > 0"
          class="card-soft p-5 stagger-item relative overflow-hidden"
          style="--stagger: 3"
        >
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
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-75"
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
              class="pointer-events-none absolute -top-1 -right-1 w-[68px] opacity-40"
            />
            <img
              src="/themes/cny/cloud-corner.png"
              alt=""
              class="pointer-events-none absolute -bottom-2 -left-2 w-[80px] opacity-35"
            />
          </template>

          <div class="relative z-10 flex items-start justify-between gap-2 mb-3.5">
            <div class="min-w-0">
              <h2 class="text-[15px] font-semibold text-ink">客源渠道 ROI 排行</h2>
              <p class="text-[11px] text-ink-muted mt-0.5">扣除渠道返点后的真实净营收与客单价</p>
            </div>
            <span class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[10.5px] font-semibold">
              🏆 {{ stats.channelRoi[0].source }}
            </span>
          </div>

          <div class="relative z-10 space-y-2.5 tabular-nums">
            <div
              v-for="(ch, idx) in stats.channelRoi"
              :key="ch.source"
              class="rounded-2xl bg-canvas/80 px-3.5 py-2.5 space-y-1.5"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span
                    class="w-5 h-5 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0"
                    :class="idx === 0 ? 'btn-rose text-white' : 'bg-brand-soft text-brand-deep'"
                  >
                    {{ idx + 1 }}
                  </span>
                  <div class="min-w-0">
                    <div class="text-[13px] font-semibold text-ink truncate">{{ ch.source }}</div>
                    <div class="text-[10.5px] text-ink-muted truncate">
                      {{ ch.orderCount }} 单 · 均价 {{ ui.formatMoney(ch.avgOrderValue) }}
                      <span v-if="ch.commission > 0" class="ml-1 text-status-danger-text">
                        · 返点 -{{ ui.formatMoney(ch.commission) }}
                      </span>
                    </div>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <div class="text-[14px] font-bold text-brand-deep">
                    {{ ui.formatMoney(ch.netRevenue) }}
                  </div>
                  <div class="text-[10px] text-ink-muted">占 {{ ch.sharePct }}%</div>
                </div>
              </div>
              <div class="h-1.5 rounded-full bg-brand-soft overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :style="{
                    width: `${Math.max(6, Math.round((ch.netRevenue / Math.max(1, stats.channelRoi[0].netRevenue)) * 100))}%`,
                    background: ui.themeConfig.progressGrad,
                  }"
                />
              </div>
            </div>
          </div>
        </section>

        <!-- Ledger List (Synced to Year or Month) -->
        <section class="card-soft p-5 stagger-item relative overflow-hidden" style="--stagger: 4">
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
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-78"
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
              class="pointer-events-none absolute -top-1 -right-1 w-[68px] opacity-40"
            />
            <img
              src="/themes/cny/cloud-corner.png"
              alt=""
              class="pointer-events-none absolute -bottom-2 -left-2 w-[80px] opacity-35"
            />
          </template>
          <div class="relative z-10 flex items-center justify-between mb-3">
            <h2 class="text-[15px] font-semibold text-ink">{{ mode === 'all' ? '全年收支手账' : '当月收支手账' }}</h2>
            <span class="text-[11px] text-ink-muted tabular-nums">
              {{ mode === 'all' ? '全年支出' : '本月支出' }} {{ ui.formatMoney(stats.summary.expenseTotal) }}
            </span>
          </div>

          <div v-if="stats.ledger.length > 0" class="relative z-10 space-y-2.5">
            <template v-for="item in stats.ledger" :key="item.id">
              <van-swipe-cell
                v-if="item.kind === 'EXPENSE'"
                class="rounded-2xl overflow-hidden"
              >
                <div
                  class="flex items-center justify-between p-2.5 rounded-2xl bg-canvas/80 pressable cursor-pointer"
                  @click="openEditExpenseModal(item)"
                >
                  <div class="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      class="w-9 h-9 rounded-[13px] flex items-center justify-center shrink-0 bg-[#FAF0F3] text-[#AD7485]"
                    >
                      <IconLipstick :size="17" />
                    </div>
                    <div class="min-w-0">
                      <div class="text-[14px] font-medium text-ink truncate">{{ item.title }}</div>
                      <div class="text-[11px] text-ink-muted mt-0.5 tabular-nums truncate">
                        {{ item.date }} · {{ item.subtitle }}
                      </div>
                    </div>
                  </div>
                  <span class="text-[15px] font-semibold tabular-nums shrink-0 text-ink-secondary">
                    -{{ ui.formatMoney(item.amount, '') }}
                  </span>
                </div>
                <template #right>
                  <div class="flex h-full pl-1.5 gap-1.5">
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#5B9BD5] text-[12.5px] font-medium"
                      @click.stop="openEditExpenseModal(item)"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      class="h-full px-3.5 rounded-2xl bg-white text-[#E5484D] text-[12.5px] font-semibold"
                      @click.stop="deleteExpenseItem(item)"
                    >
                      删除
                    </button>
                  </div>
                </template>
              </van-swipe-cell>

              <div
                v-else
                class="flex items-center justify-between p-2.5 rounded-2xl bg-canvas/80"
                :class="item.orderId ? 'pressable cursor-pointer' : ''"
                @click="item.orderId && router.push(`/orders/${item.orderId}`)"
              >
                <div class="flex items-center gap-3 min-w-0 pr-2">
                  <div
                    class="w-9 h-9 rounded-[13px] flex items-center justify-center shrink-0 bg-[#FAF0F3] text-[#AD7485]"
                  >
                    <IconLoveNote :size="17" />
                  </div>
                  <div class="min-w-0">
                    <div class="text-[14px] font-medium text-ink truncate">{{ item.title }}</div>
                    <div class="text-[11px] text-ink-muted mt-0.5 tabular-nums truncate">
                      {{ item.date }} · {{ item.subtitle }}
                    </div>
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="text-[15px] font-semibold tabular-nums text-brand-deep">
                    +{{ ui.formatMoney(item.amount, '') }}
                  </span>
                  <ChevronRight v-if="item.orderId" class="w-3.5 h-3.5 text-ink-muted/70" />
                </div>
              </div>
            </template>
          </div>
          <CuteEmptyState
            v-else
            variant="finance"
            :title="mode === 'all' ? '全年收支手账还是空的' : '本月收支手账还是空的'"
            description="收款入账或点右上角「+」记录支出后会显示在这里"
            compact
          />
        </section>
      </div>
    </div>

    <!-- Add Expense Bottom Sheet -->
    <van-popup
      v-model:show="showExpenseModal"
      teleport="body"
      position="bottom"
      round
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet space-y-3.5">
        <div class="sheet-grabber" />
        <div class="sheet-header !mb-0.5">
          <div class="min-w-0">
            <h3 class="sheet-title">
              {{ editingExpenseId ? '编辑工作室支出' : '记录工作室支出' }}
            </h3>
            <p class="sheet-subtitle">记一笔彩妆耗材、交通或日常开支，自动计入净收益</p>
          </div>
          <button type="button" class="icon-btn-white shrink-0" @click="showExpenseModal = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="sheet-card p-4 space-y-3.5">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="cat in expenseCategories"
              :key="cat"
              type="button"
              class="pressable px-3.5 h-8 rounded-full text-[13px] font-medium"
              :class="expenseForm.category === cat ? 'bg-brand text-white' : 'bg-brand-soft/75 text-ink-secondary'"
              @click="expenseForm.category = cat"
            >
              {{ cat }}
            </button>
          </div>

          <div v-if="expenseForm.category === '其他'">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">支出标题</label>
            <input
              v-model.trim="expenseForm.customTitle"
              type="text"
              placeholder="请输入支出标题，如：房租水电、化妆灯具..."
              class="w-full input-silk px-3.5 h-[44px]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">支出金额</label>
              <div class="input-affix-wrap !h-[44px]">
                <span class="input-affix-unit mr-1.5">¥</span>
                <input
                  v-model.number="expenseForm.amount"
                  type="number"
                  inputmode="decimal"
                  placeholder="0"
                  class="font-semibold tabular-nums"
                />
              </div>
            </div>
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">发生日期</label>
              <label class="relative flex items-center justify-between input-silk px-3.5 h-[44px] cursor-pointer">
                <span class="text-[14px] font-medium text-ink tabular-nums">
                  {{ dayjs(expenseForm.incurredAt).format('YYYY.MM.DD') }}
                </span>
                <IconTabCalendar :size="15" class="text-brand shrink-0" />
                <input
                  v-model="expenseForm.incurredAt"
                  type="date"
                  class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">备注说明</label>
            <textarea
              v-model.trim="expenseForm.note"
              rows="3"
              placeholder="如：CPB隔离补货、假睫毛、早妆专车费"
              class="w-full input-silk px-3.5 py-3 min-h-[80px] leading-relaxed"
            />
          </div>
        </div>

        <button
          type="button"
          :disabled="savingExpense"
          class="btn-unified w-full btn-rose text-white disabled:opacity-60"
          @click="saveExpense"
        >
          {{ savingExpense ? '正在保存...' : editingExpenseId ? '保存修改' : '保存这笔支出' }}
        </button>
      </div>
    </van-popup>

    <AnnualRecapModal v-model:show="showAnnualRecap" :year="year" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import dayjs from 'dayjs';
import { showConfirmDialog, showToast } from 'vant';
import * as echarts from 'echarts/core';
import { BarChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { ChevronRight, Sparkles, X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useDataSyncStore } from '@/stores/dataSync';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { escapeHtml } from '@/utils/safeUrl';
import { hapticLight } from '@/utils/haptics';
import {
  IconExportBill,
  IconLashEyeClosed,
  IconLashEyeOpen,
  IconLipstick,
  IconLoveNote,
  IconPlusAction,
  IconTabCalendar,
  IconTabLedger,
} from '@/components/icons/BeautyIcons';
import CuteEmptyState from '@/components/CuteEmptyState.vue';
import MonthGlassSwitcher from '@/components/MonthGlassSwitcher.vue';
import AnnualRecapModal from '@/components/AnnualRecapModal.vue';
import RollingNumber from '@/components/RollingNumber.vue';
import IncomeGoalRing from '@/components/IncomeGoalRing.vue';
import type { StatsOverview } from '@/types';

defineOptions({ name: 'FinanceView' });

echarts.use([BarChart, PieChart, GridComponent, TooltipComponent, CanvasRenderer]);

const router = useRouter();
const ui = useUiStore();
const dataSync = useDataSyncStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

let seenFinanceVer = dataSync.financeVer;
let seenOrdersVer = dataSync.ordersVer;
let statsReqSeq = 0;

const year = ref(dayjs().year());
const month = ref(dayjs().month() + 1);
const showAnnualRecap = ref(false);

const mode = ref<'all' | 'service_date' | 'cash_date'>('service_date');
const modeIndex = computed(() => (mode.value === 'all' ? 0 : mode.value === 'service_date' ? 1 : 2));
function switchMode(next: 'all' | 'service_date' | 'cash_date') {
  if (mode.value === next) return;
  hapticLight();
  mode.value = next;
}
const stats = ref<StatsOverview | null>(null);
const loading = ref(true);
const assistantDues = ref<any[]>([]);
const assistantTotalDue = ref(0);

async function fetchAssistantDues() {
  try {
    const { data } = await http.get('/orders/assistant-dues');
    assistantDues.value = data?.orders || [];
    assistantTotalDue.value = data?.totalDue || 0;
  } catch {
    // non-fatal
  }
}

const settlingAssistantId = ref<string | null>(null);
const savingExpense = ref(false);

async function settleAssistantFee(item: any) {
  if (settlingAssistantId.value) return;
  settlingAssistantId.value = item.id;
  try {
    await http.post(`/orders/${item.id}/settle-assistant`, { recordExpense: true });
    showToast(`已结清 ${item.assistantName || '助理'} ¥${item.assistantFee} 并记入开支`);
    await Promise.all([fetchAssistantDues(), fetchStats()]);
  } catch {
    showToast('结算失败，请重试');
  } finally {
    settlingAssistantId.value = null;
  }
}
const hasTrendData = computed(() =>
  Boolean(stats.value?.trend?.some((t) => Number(t.revenue || 0) > 0))
);
const animatedRevenue = ref(0);

const barChartRef = ref<HTMLElement | null>(null);
const pieChartRef = ref<HTMLElement | null>(null);
let barChart: echarts.ECharts | null = null;
let pieChart: echarts.ECharts | null = null;

// Reactive palette driven directly by centralized 10-theme registry
const pieColors = computed(() => ui.themeConfig.echarts.pieColors);

const showExpenseModal = ref(false);
const editingExpenseId = ref<string | null>(null);
const expenseCategories = ['耗材采购', '交通打车', '助理费用', '推广返点', '工作室杂费', '其他'];
const expenseForm = reactive({
  category: '耗材采购',
  customTitle: '',
  amount: 0,
  incurredAt: dayjs().format('YYYY-MM-DD'),
  note: '',
});

function openNewExpenseModal() {
  editingExpenseId.value = null;
  expenseForm.category = '耗材采购';
  expenseForm.customTitle = '';
  expenseForm.amount = 0;
  expenseForm.incurredAt = dayjs().format('YYYY-MM-DD');
  expenseForm.note = '';
  showExpenseModal.value = true;
}

function openEditExpenseModal(item: any) {
  const rawId = item.rawId || String(item.id || '').replace(/^exp-/, '');
  if (!rawId) return;
  editingExpenseId.value = rawId;
  if (expenseCategories.includes(item.title)) {
    expenseForm.category = item.title;
    expenseForm.customTitle = '';
  } else {
    expenseForm.category = '其他';
    expenseForm.customTitle = item.title || '';
  }
  expenseForm.amount = Number(item.amount || 0);
  expenseForm.incurredAt = item.date || dayjs().format('YYYY-MM-DD');
  expenseForm.note = item.subtitle === '日常支出' ? '' : item.subtitle || '';
  showExpenseModal.value = true;
}

async function deleteExpenseItem(item: any) {
  const rawId = item.rawId || String(item.id || '').replace(/^exp-/, '');
  if (!rawId) return;
  try {
    await showConfirmDialog({
      title: '删除支出记录',
      message: `确定删除「${item.title} · ¥${item.amount}」吗？`,
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/expenses/${rawId}`);
    showToast('已删除该笔支出');
    dataSync.bump('finance');
    seenFinanceVer = dataSync.financeVer;
    await Promise.all([fetchStats(), fetchAssistantDues()]);
  } catch {
    // cancelled
  }
}

let revenueRafId: number | null = null;
function animateTo(target: number) {
  if (revenueRafId !== null) {
    cancelAnimationFrame(revenueRafId);
    revenueRafId = null;
  }
  const start = animatedRevenue.value;
  const diff = target - start;
  const duration = 320;
  const t0 = performance.now();
  function step(now: number) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    animatedRevenue.value = Math.round(start + diff * eased);
    if (p < 1) {
      revenueRafId = requestAnimationFrame(step);
    } else {
      revenueRafId = null;
    }
  }
  revenueRafId = requestAnimationFrame(step);
}

async function fetchStats() {
  const seq = ++statsReqSeq;
  loading.value = true;
  try {
    const { data } = await http.get('/stats/overview', {
      params: { year: year.value, month: month.value, mode: mode.value },
    });
    if (seq !== statsReqSeq) return;
    stats.value = data;
    animateTo(data.summary.totalRevenue || 0);
  } catch {
    if (seq === statsReqSeq) showToast('加载账本失败');
  } finally {
    if (seq === statsReqSeq) {
      loading.value = false;
      await nextTick();
      renderCharts();
    }
  }
}

function clampTooltipPosition(
  point: number[],
  _params: any,
  _dom: any,
  _rect: any,
  size: { contentSize: [number, number]; viewSize: [number, number] }
) {
  const [x, y] = point;
  const [boxW, boxH] = size.contentSize;
  const [viewW, viewH] = size.viewSize;
  // Auto-shift rightward when tapping left slices/bars & leftward on right slices/bars
  const safeX = Math.max(8, Math.min(x - boxW / 2, viewW - boxW - 8));
  const safeY = y - boxH - 12 >= 4 ? y - boxH - 12 : Math.min(viewH - boxH - 4, y + 12);
  return [safeX, safeY];
}

function renderCharts() {
  if (!stats.value) return;

  const ec = ui.themeConfig.echarts;
  // Ensure crisp readable tooltip text even on light cream tooltips (sakura & cny)!
  const tooltipTextColor =
    ui.activeTheme === 'sakura'
      ? '#422430'
      : ui.activeTheme === 'cny'
        ? '#6C1412'
        : '#F5EFE8';
  const showTooltipBorder = ui.isDarkSurface || ui.isSakura || ui.isCny;

  if (barChartRef.value && hasTrendData.value) {
    if (barChart && barChart.getDom() !== barChartRef.value) {
      barChart.dispose();
      barChart = null;
    }
    if (!barChart) barChart = echarts.init(barChartRef.value);
    const trend = stats.value.trend;
    const isYearView = mode.value === 'all';
    const currentMonthKey = dayjs().format('YYYY-MM');
    const activeGrad = [
      { offset: 0, color: ec.barActive[0] },
      { offset: 1, color: ec.barActive[1] },
    ];
    const inactiveGrad = [
      { offset: 0, color: ec.barInactive[0] },
      { offset: 1, color: ec.barInactive[1] },
    ];
    barChart.setOption({
      grid: { left: 6, right: 6, top: 18, bottom: 24, containLabel: false },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'none' },
        confine: true,
        position: clampTooltipPosition,
        backgroundColor: ec.tooltipBg,
        borderColor: ec.tooltipBorder,
        borderWidth: showTooltipBorder ? 1 : 0,
        borderRadius: 10,
        padding: [6, 10],
        textStyle: { color: tooltipTextColor, fontSize: 12 },
        formatter: (params: any) => {
          const p = params[0];
          const label = escapeHtml(isYearView ? `${p.name}月` : p.name);
          return `${label}：${ui.privacyMode ? '¥****' : '¥' + Number(p.value).toLocaleString()}`;
        },
      },
      xAxis: {
        type: 'category',
        data: trend.map((t) => (isYearView ? t.label.replace('月', '') : t.label)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: ec.axisColor, fontSize: isYearView ? 10 : 11, interval: 0 },
      },
      yAxis: {
        type: 'value',
        show: false,
      },
      series: [
        {
          type: 'bar',
          barWidth: isYearView ? 12 : 22,
          data: trend.map((t, idx) => {
            const isHighlighted = isYearView ? t.month === currentMonthKey : idx === trend.length - 1;
            return {
              value: t.revenue,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, isHighlighted ? activeGrad : inactiveGrad),
                borderRadius: isYearView ? [6, 6, 6, 6] : [10, 10, 10, 10],
              },
            };
          }),
        },
      ],
    });
  } else if (barChart) {
    barChart.dispose();
    barChart = null;
  }

  if (pieChartRef.value && stats.value.breakdown.length > 0) {
    if (pieChart && pieChart.getDom() !== pieChartRef.value) {
      pieChart.dispose();
      pieChart = null;
    }
    if (!pieChart) pieChart = echarts.init(pieChartRef.value);
    pieChart.setOption({
      color: pieColors.value,
      tooltip: {
        trigger: 'item',
        confine: true,
        position: clampTooltipPosition,
        backgroundColor: ec.tooltipBg,
        borderColor: ec.tooltipBorder,
        borderWidth: showTooltipBorder ? 1 : 0,
        borderRadius: 10,
        padding: [6, 10],
        textStyle: { color: tooltipTextColor, fontSize: 12 },
        formatter: (p: any) =>
          `${escapeHtml(p.name)}：${ui.privacyMode ? '¥****' : '¥' + Number(p.value).toLocaleString()} (${Number(p.percent) || 0}%)`,
      },
      series: [
        {
          type: 'pie',
          radius: ['46px', '64px'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: { show: false },
          labelLine: { show: false },
          itemStyle: {
            borderRadius: 8,
            borderColor: ec.pieBorder,
            borderWidth: 2.5,
          },
          data: stats.value.breakdown,
        },
      ],
    });
  } else if (pieChart) {
    pieChart.dispose();
    pieChart = null;
  }
}

function onMonthStep({ year: y, month: m }: { year: number; month: number }) {
  year.value = y;
  month.value = m;
}

function jumpToCurrentMonth() {
  const now = dayjs();
  year.value = now.year();
  month.value = now.month() + 1;
}

async function saveExpense() {
  if (savingExpense.value) return;
  if (!expenseForm.amount || expenseForm.amount <= 0) {
    showToast('请输入有效金额');
    return;
  }
  const finalCategory =
    expenseForm.category === '其他' && expenseForm.customTitle.trim()
      ? expenseForm.customTitle.trim()
      : expenseForm.category;
  savingExpense.value = true;
  try {
    const payload = {
      category: finalCategory,
      amount: expenseForm.amount,
      incurredAt: expenseForm.incurredAt,
      note: expenseForm.note,
    };
    if (editingExpenseId.value) {
      await http.put(`/expenses/${editingExpenseId.value}`, payload);
      showToast('支出修改已保存');
    } else {
      await http.post('/expenses', payload);
      showToast('支出已入账');
    }
    showExpenseModal.value = false;
    editingExpenseId.value = null;
    expenseForm.customTitle = '';
    expenseForm.amount = 0;
    expenseForm.note = '';
    dataSync.bump('finance');
    seenFinanceVer = dataSync.financeVer;
    fetchStats();
  } catch {
    showToast('保存支出失败');
  } finally {
    savingExpense.value = false;
  }
}

async function exportCsv() {
  try {
    const res = await http.get('/stats/export', {
      params: { year: year.value, month: month.value, mode: mode.value },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    const suffix = mode.value === 'all' ? `${year.value}全年` : `${year.value}-${String(month.value).padStart(2, '0')}`;
    a.download = `晴记账本-${suffix}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast('账单已导出');
  } catch {
    showToast('导出失败');
  }
}

function onChartResize() {
  barChart?.resize();
  pieChart?.resize();
}

watch([year, month, mode], () => {
  fetchStats();
});
watch([() => ui.privacyMode, () => ui.activeTheme], () => {
  renderCharts();
});
onMounted(() => {
  seenFinanceVer = dataSync.financeVer;
  seenOrdersVer = dataSync.ordersVer;
  void Promise.all([fetchStats(), fetchAssistantDues()]);
  window.addEventListener('resize', onChartResize, { passive: true });
});
onActivated(() => {
  if (dataSync.financeVer !== seenFinanceVer || dataSync.ordersVer !== seenOrdersVer) {
    seenFinanceVer = dataSync.financeVer;
    seenOrdersVer = dataSync.ordersVer;
    void Promise.all([fetchStats(), fetchAssistantDues()]);
  } else {
    nextTick(() => onChartResize());
  }
});
onBeforeUnmount(() => {
  if (revenueRafId !== null) {
    cancelAnimationFrame(revenueRafId);
    revenueRafId = null;
  }
  window.removeEventListener('resize', onChartResize);
  barChart?.dispose();
  barChart = null;
  pieChart?.dispose();
  pieChart = null;
});
</script>
