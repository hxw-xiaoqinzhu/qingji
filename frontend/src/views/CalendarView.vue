<template>
  <div
    class="h-full flex flex-col overflow-hidden cal-no-callout"
    draggable="false"
    @selectstart.prevent
    @dragstart.prevent
    @copy.prevent
  >
    <!-- Adaptive Top Header: Transparent at rest -> Smoothly fades to UI Pink on scroll -->
    <header class="nav-adaptive px-4 pb-2.5" :style="headerStyle">
      <div class="flex items-center justify-between">
        <!-- iOS 27 Liquid Glass Left/Right Month Switcher with Rolling Digits -->
        <MonthGlassSwitcher
          :year="currentYear"
          :month="currentMonth"
          :show-reset="selectedDate !== todayStr || currentMonth !== dayjs().month() + 1 || currentYear !== dayjs().year()"
          @change="onMonthStep"
          @reset="jumpToToday"
        />

        <!-- Clean 34x34px Pure White Icon Buttons -->
        <div class="flex items-center gap-2">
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
            aria-label="生成档期海报"
            @click="showPoster = true"
          >
            <IconPosterCard :size="17" />
          </button>
        </div>
      </div>
    </header>

    <!-- Scrollable Body -->
    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-8" @scroll.passive="onPaneScroll">
      <!-- In-Flow 1:1 Height-Reserved Skeleton (Hides cleanly when loaded) -->
      <div v-if="initialLoading">
        <div class="flex items-center gap-2 mb-3">
          <div class="skeleton-box h-[28px] w-[104px] rounded-full" />
          <div class="skeleton-box h-[28px] w-[124px] rounded-full" />
          <div class="skeleton-box h-[28px] w-[96px] rounded-full" />
        </div>
        <section class="card-soft px-2.5 pt-3.5 pb-2.5">
          <div class="grid grid-cols-7 place-items-center mb-1.5 px-1 h-[16px]">
            <div v-for="w in 7" :key="'sw-' + w" class="skeleton-box h-3 w-4 rounded-full" />
          </div>
          <div class="px-1 py-1 grid grid-cols-7 gap-y-1.5 gap-x-0">
            <div v-for="d in 42" :key="'sd-' + d" class="h-[60px] flex items-center justify-center">
              <div class="skeleton-box flex-1 h-full mx-[2px] rounded-[15px]" />
            </div>
          </div>
          <div class="px-1.5 pt-0.5 flex items-center gap-3.5 h-[18px]">
            <div class="skeleton-box h-3 w-12 rounded-full" />
            <div class="skeleton-box h-3 w-12 rounded-full" />
            <div class="skeleton-box h-3 w-12 rounded-full" />
            <div class="skeleton-box h-3 w-10 rounded-full" />
          </div>
        </section>
        <!-- Almanac Card Skeleton -->
        <section class="card-soft p-4 mt-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="skeleton-box h-4 w-44 rounded-lg" />
            <div class="skeleton-box h-6 w-16 rounded-full" />
          </div>
          <div class="skeleton-box h-4 w-full rounded-lg" />
          <div class="skeleton-box h-4 w-4/5 rounded-lg" />
        </section>
      </div>

      <div v-else>
      <!-- Monthly Quick Insight Pills -->
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar mb-3">
        <div
          class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full bg-white/90 flex items-center gap-1.5 text-[11px]"
          :class="{ 'cny-cream-pill': ui.isCny }"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
          <span class="text-ink-secondary">本月已排</span>
          <strong class="text-ink font-semibold tabular-nums">{{ monthOrderCount }} 单</strong>
        </div>
        <div
          class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full bg-white/90 flex items-center gap-1.5 text-[11px]"
          :class="{ 'cny-cream-pill': ui.isCny }"
        >
          <span class="w-2.5 h-1 rounded-full bg-brand/45 shrink-0" />
          <span class="text-ink-secondary">好日子空档</span>
          <strong class="text-brand-deep font-semibold tabular-nums">{{ freeAuspiciousCount }} 天</strong>
        </div>
        <button
          type="button"
          class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full bg-white/90 flex items-center gap-1 text-[11px] font-medium text-brand-deep pressable"
          :class="{ 'cny-cream-pill': ui.isCny }"
          @click="showYearHeatmap = true"
        >
          <span>🔥 全年热力</span>
        </button>
        <div
          v-if="monthPendingBalance > 0"
          class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full bg-white/90 flex items-center gap-1.5 text-[11px] pressable cursor-pointer"
          :class="{ 'cny-cream-pill': ui.isCny }"
          @click="router.push('/orders?status=PENDING_BALANCE')"
        >
          <span class="text-ink-secondary">待收</span>
          <strong class="text-status-danger-text font-semibold tabular-nums">{{ ui.formatMoney(monthPendingBalance) }}</strong>
        </div>
      </div>

      <!-- Today's Early-Morning Mission Countdown & Kit Card (Auto-appears on booking days) -->
      <MorningMissionCard
        v-if="todayActiveOrders.length > 0"
        :orders="todayActiveOrders"
        @open-order="(id) => router.push(`/orders/${id}`)"
      />

      <!-- Native-App 120fps 3-Month Carousel Card -->
      <section
        class="card-soft cal-no-callout px-2.5 pt-3.5 pb-2.5 select-none overflow-hidden flex flex-col justify-center relative"
        :class="[`cal-theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface, 'is-christmas': ui.isChristmas, 'is-cny': ui.isCny }]"
        @selectstart.prevent
        @dragstart.prevent
      >
        <img
          v-if="ui.isChristmas"
          src="/themes/christmas/holly-corner.png"
          alt=""
          class="pointer-events-none absolute -top-2 -right-2 w-[50px] opacity-22 z-0"
        />
        <template v-else-if="ui.isCny">
          <img
            src="/themes/cny/plum-blossom-corner.png"
            alt=""
            class="pointer-events-none absolute -top-1 -right-1 w-[62px] opacity-30 z-0"
          />
          <img
            src="/themes/cny/cloud-corner.png"
            alt=""
            class="pointer-events-none absolute -bottom-3 -left-2 w-[66px] opacity-25 z-0"
          />
        </template>
        <!-- Centered Weekday Header -->
        <div class="relative z-10 grid grid-cols-7 place-items-center text-center text-[11px] font-medium mb-1.5 px-1">
          <span
            v-for="(w, idx) in ['一', '二', '三', '四', '五', '六', '日']"
            :key="w"
            :class="idx >= 5 ? 'text-brand' : 'text-ink-muted'"
          >
            {{ w }}
          </span>
        </div>

        <!-- 3-Panel Pre-rendered GPU Track (Prev | Current | Next) -->
        <div
          ref="viewportRef"
          class="relative z-10 overflow-hidden w-full cal-viewport"
          @touchstart.passive="onTouchStart"
          @touchmove="onTouchMove"
          @touchend.passive="onTouchEnd"
          @touchcancel.passive="onTouchEnd"
        >
          <div
            ref="trackRef"
            class="flex w-[300%] cal-track"
            style="transform: translate3d(-33.333333%, 0, 0)"
            @transitionend="onTrackTransitionEnd"
            @transitioncancel="onTrackTransitionEnd"
          >
            <div
              v-for="panel in threeMonthPanels"
              :key="panel.key"
              class="w-1/3 px-1 py-1 grid grid-cols-7 gap-y-1.5 gap-x-0 cal-panel"
            >
              <div
                v-for="cell in panel.cells"
                :key="cell.date"
                class="h-[60px] flex items-center justify-center"
              >
                <div
                  class="relative flex-1 h-full flex flex-col items-center justify-center cursor-pointer active:opacity-75 transition-all"
                  :class="[
                    cell.shapeClass,
                    cell.tagLabel
                      ? [
                          cell.tileClass,
                          cell.isToday ? ui.themeConfig.calendar.todayRingClass : '',
                        ]
                      : cell.isToday
                        ? ui.themeConfig.calendar.todayBgClass
                        : cell.date === selectedDate
                          ? ui.themeConfig.calendar.selectedBgClass
                          : cell.inCurrentMonth
                            ? 'text-ink'
                            : 'text-ink-muted/55',
                  ]"
                  @click="selectDate(cell.date)"
                  @touchstart.passive="startCellLongPress(cell.date, $event)"
                  @touchmove.passive="moveCellLongPress($event)"
                  @touchend.passive="cancelCellLongPress"
                  @touchcancel.passive="cancelCellLongPress"
                  @contextmenu.prevent="openLongPressMenu(cell.date)"
                  @selectstart.prevent
                >
                  <!-- Harmoniously Centered Stack: Day + Lunar + Crisp Tag (pointer-events-none prevents iOS WebKit text-node hit & Copy callout!) -->
                  <div class="pointer-events-none relative z-10 flex flex-col items-center justify-center text-center leading-none">
                    <span
                      class="text-[15px] font-semibold tabular-nums leading-none"
                      :class="cell.dayTextClass"
                    >
                      {{ cell.day }}
                    </span>
                    <span
                      class="text-[9.5px] leading-none mt-[4px]"
                      :class="
                        cell.tagLabel
                          ? cell.lunarTextClass
                          : cell.isToday
                            ? (cell.lunarTextClass || 'opacity-80')
                            : cell.date === selectedDate
                              ? 'opacity-80'
                              : cell.lunarTextClass
                      "
                    >
                      {{ cell.lunarLabel }}
                    </span>
                    <span
                      v-if="cell.tagLabel"
                      class="text-[9.5px] font-semibold leading-none mt-[4px] whitespace-nowrap tabular-nums"
                      :class="cell.tagTextClass"
                    >
                      {{ cell.tagLabel }}
                    </span>
                  </div>

                  <!-- Top-Right Warm Gold Dot when a Booked Day ALSO has a Personal Reminder -->
                  <span
                    v-if="cell.hasDualReminder && cell.inCurrentMonth"
                    class="pointer-events-none absolute top-[5px] right-[5px] w-[7px] h-[7px] rounded-full bg-[#FFE29A] ring-[1.5px] ring-white/95"
                  />

                  <!-- Festive Day Mini Badge in Christmas & CNY Themes -->
                  <span
                    v-if="ui.isChristmas && cell.inCurrentMonth && (cell.date.endsWith('-12-24') || cell.date.endsWith('-12-25')) && !cell.tagLabel"
                    class="pointer-events-none absolute top-[4px] right-[4px] text-[9px] leading-none"
                  >
                    🎄
                  </span>
                  <span
                    v-else-if="ui.isCny && cell.inCurrentMonth && (cell.lunarLabel === '春节' || cell.lunarLabel === '除夕' || cell.lunarLabel === '元宵' || cell.lunarLabel === '正月' || cell.lunarLabel === '三十' || cell.date.endsWith('-01-01')) && !cell.tagLabel"
                    class="pointer-events-none absolute top-[4px] right-[4px] text-[9px] leading-none"
                  >
                    🏮
                  </span>

                  <!-- Floating Bottom Bar ONLY on Free Auspicious Days -->
                  <span
                    v-if="!cell.tagLabel && cell.isGoodWedding && cell.inCurrentMonth"
                    class="pointer-events-none absolute bottom-[5px] left-1/2 -translate-x-1/2 w-3 h-[2.5px] rounded-full"
                    :class="cell.isToday && ui.themeConfig.calendar.todayGoodBarClass ? ui.themeConfig.calendar.todayGoodBarClass : 'bg-brand/40'"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Minimal Legend (Clearly Distinguishing Booked Schedule vs Personal Reminder & Rest Day) -->
        <div class="relative z-10 px-1.5 pt-0.5 flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-muted">
          <span class="flex items-center gap-1.5">
            <i class="w-3 h-[2.5px] rounded-full bg-brand/40 inline-block" />好日子
          </span>
          <span class="flex items-center gap-1.5">
            <i class="w-2.5 h-2.5 rounded-[4px] btn-rose inline-block" />档期
          </span>
          <span class="flex items-center gap-1.5">
            <i class="w-2.5 h-2.5 rounded-[4px] cal-reminder-tile inline-block" />提醒
          </span>
          <span class="flex items-center gap-1.5">
            <i class="w-2.5 h-2.5 rounded-[4px] bg-status-rest-bg border border-ink-muted/20 inline-block" />休息
          </span>
          <span class="ml-auto text-[10px] text-ink-muted/80">长按日期快捷操作</span>
        </div>
      </section>

      <!-- Selected Date Lunar Almanac Card (农历 + 宜 / 忌) -->
      <section class="card-soft p-4 mt-3.5 space-y-2.5 relative overflow-hidden">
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
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <template v-else-if="ui.isStarlight">
          <img
            src="/themes/starlight/card-soft-scene.jpg?v=2"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <template v-else-if="ui.isCny">
          <img
            src="/themes/cny/card-almanac.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
        </template>
        <div class="relative z-10 flex items-center justify-between gap-2">
          <div class="min-w-0 flex items-center flex-wrap gap-1.5">
            <span class="text-[14.5px] font-semibold text-ink tabular-nums">
              {{ selectedAlmanac.solarText }} {{ selectedAlmanac.weekdayText }}
            </span>
            <span class="text-[12px] text-[#9A7481] font-medium">
              {{ selectedAlmanac.lunarFullText }}
            </span>
            <span
              v-if="selectedAlmanac.isAuspiciousWedding"
              class="px-2 py-0.5 rounded-full bg-[#FAF0F3] text-[#B8637D] text-[10px] font-semibold"
            >
              宜嫁娶
            </span>
          </div>

          <div class="shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              class="px-2.5 h-[26px] rounded-full bg-[#FEF4E6] text-[#B56D28] text-[11px] font-semibold pressable"
              @click="createReminderOnSelectedDate"
            >
              + 记提醒
            </button>
            <button
              type="button"
              class="px-2.5 h-[26px] rounded-full btn-rose text-white text-[11px] font-semibold pressable"
              @click="createOrderOnSelectedDate"
            >
              + 排新单
            </button>
          </div>
        </div>

        <div class="relative z-10 pt-2 border-t border-[#F4EAEF] space-y-1.5 text-[12px]">
          <div class="flex items-start gap-2">
            <span
              class="w-[18px] h-[18px] rounded-full bg-[#FAF0F3] text-[#B8637D] text-[10.5px] font-semibold flex items-center justify-center shrink-0 mt-0.5"
            >
              宜
            </span>
            <p class="flex-1 text-ink-secondary leading-relaxed">
              {{ selectedAlmanac.yi.join(' · ') }}
            </p>
          </div>
          <div class="flex items-start gap-2">
            <span
              class="w-[18px] h-[18px] rounded-full bg-[#F3EEF0] text-[#8E7B82] text-[10.5px] font-semibold flex items-center justify-center shrink-0 mt-0.5"
            >
              忌
            </span>
            <p class="flex-1 text-ink-muted leading-relaxed">
              {{ selectedAlmanac.ji.join(' · ') }}
            </p>
          </div>
        </div>
      </section>
      </div>
    </div>

    <!-- Day Schedule & Reminders Popup (Generous default height, pinned bottom buttons, borderless pure-white cards) -->
    <van-popup
      v-model:show="showDayScheduleSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ minHeight: 'calc(var(--app-height, 100vh) * 0.64)', maxHeight: 'calc(var(--app-height, 100vh) * 0.86)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="min-height: calc(var(--app-height, 100vh) * 0.64); max-height: calc(var(--app-height, 100vh) * 0.86)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3.5 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink tabular-nums">{{ selectedDateHeading }} · 当日安排</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">
              <template v-if="selectedDayOrders.length > 0">{{ selectedDayOrders.length }} 场档期</template>
              <template v-if="selectedDayOrders.length > 0 && selectedDayReminders.length > 0"> · </template>
              <template v-if="selectedDayReminders.length > 0">{{ selectedDayReminders.length }} 条提醒</template>
              · 左滑可编辑或删除
            </p>
          </div>
          <button type="button" class="icon-btn-white" @click="showDayScheduleSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-1">
          <!-- Orders Group -->
          <div v-if="selectedDayOrders.length > 0" class="space-y-2.5">
            <div v-if="selectedDayReminders.length > 0" class="text-[11.5px] font-semibold text-ink-muted px-0.5">
              妆造档期
            </div>
            <van-swipe-cell
              v-for="order in selectedDayOrders"
              :key="'pop-' + order.id"
              class="rounded-[20px] overflow-hidden"
            >
              <article
                class="bg-white rounded-[20px] p-4 pl-5 relative overflow-hidden pressable cursor-pointer"
                @click="openOrderDetailFromSheet(order.id)"
              >
                <span
                  class="absolute left-0 top-3 bottom-3 w-1 rounded-r-full"
                  :class="statusMeta(order.status, order.balanceDue).ribbonClass"
                />
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[12px] font-semibold tabular-nums whitespace-nowrap">
                    {{ order.startTime }} - {{ order.endTime }}
                  </span>
                  <span
                    class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                    :class="[statusMeta(order.status, order.balanceDue).bgClass, statusMeta(order.status, order.balanceDue).textClass]"
                  >
                    {{ statusMeta(order.status, order.balanceDue).label }}
                  </span>
                </div>
                <div class="flex items-center justify-between mt-3">
                  <div class="min-w-0 pr-3">
                    <div class="text-[15px] font-semibold text-ink truncate">
                      {{ order.clientName }}
                      <span class="text-[13px] font-normal text-ink-secondary">· {{ order.serviceType }}</span>
                    </div>
                    <p class="text-[12px] text-ink-muted mt-1 truncate flex items-center gap-1">
                      <IconPearlPin :size="13" class="text-brand shrink-0" />
                      <span class="truncate">{{ order.location || '待确认地点' }}</span>
                    </p>
                  </div>
                  <div class="text-right shrink-0 tabular-nums">
                    <div class="text-[16px] font-semibold text-ink">
                      <span class="text-[11px] font-normal mr-0.5">¥</span>{{ ui.formatMoney(order.totalAmount, '') }}
                    </div>
                    <div v-if="order.balanceDue > 0" class="text-[11px] text-status-danger-text mt-0.5">
                      尾款 {{ ui.formatMoney(order.balanceDue) }}
                    </div>
                  </div>
                </div>
              </article>
              <template #right>
                <div class="flex h-full pl-2 gap-1.5">
                  <button
                    v-if="order.balanceDue > 0"
                    type="button"
                    class="h-full px-3.5 rounded-[18px] bg-white text-[#3E9B76] text-[13px] font-medium"
                    @click.stop="quickSettleCalendarOrder(order)"
                  >
                    结清尾款
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#5B9BD5] text-[13px] font-medium"
                    @click.stop="editOrderFromSheet(order.id)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#E5484D] text-[13px] font-semibold"
                    @click.stop="deleteCalendarOrder(order)"
                  >
                    删除
                  </button>
                </div>
              </template>
            </van-swipe-cell>
          </div>

          <!-- Personal Reminders / Birthdays / Anniversaries Group -->
          <div v-if="selectedDayReminders.length > 0" class="space-y-2.5">
            <div v-if="selectedDayOrders.length > 0" class="text-[11.5px] font-semibold text-ink-muted px-0.5">
              提醒与纪念日
            </div>
            <van-swipe-cell
              v-for="rem in selectedDayReminders"
              :key="'rem-' + rem.id"
              class="rounded-[20px] overflow-hidden"
            >
              <article
                class="bg-white rounded-[20px] p-4 pl-5 relative overflow-hidden pressable cursor-pointer"
                @click="editReminderFromSheet(rem.id)"
              >
                <span class="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-[#E8A75E]" />
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5">
                    <span
                      class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      :class="[reminderTypeMeta(rem.type).badgeBg, reminderTypeMeta(rem.type).badgeText]"
                    >
                      {{ reminderTypeMeta(rem.type).label }}
                    </span>
                    <span class="text-[11px] text-ink-muted">
                      {{
                        rem.calendarType === 'LUNAR'
                          ? `农历 ${formatLunarMonthDay(rem.lunarMonth, rem.lunarDay)}`
                          : '新历'
                      }}
                      · {{ repeatTypeLabel(rem.repeatType) }}
                    </span>
                  </div>
                  <span v-if="rem.remindTime" class="text-[11.5px] font-medium text-[#B56D28] tabular-nums">
                    {{ rem.remindTime }}
                  </span>
                </div>
                <div class="text-[15px] font-semibold text-ink mt-2.5 leading-snug">
                  {{ rem.title }}
                </div>
                <p v-if="rem.note" class="text-[12px] text-ink-muted mt-1 leading-relaxed">
                  {{ rem.note }}
                </p>
              </article>
              <template #right>
                <div class="flex h-full pl-2 gap-1.5">
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#5B9BD5] text-[13px] font-medium"
                    @click.stop="editReminderFromSheet(rem.id)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#E5484D] text-[13px] font-semibold"
                    @click.stop="deleteCalendarReminder(rem)"
                  >
                    删除
                  </button>
                </div>
              </template>
            </van-swipe-cell>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5 mt-3.5 shrink-0">
          <button
            type="button"
            class="btn-unified btn-glass text-[#B56D28] font-semibold"
            @click="createReminderOnSelectedDate"
          >
            + 记提醒
          </button>
          <button
            type="button"
            class="btn-unified btn-rose text-white"
            @click="createOrderOnSelectedDate"
          >
            + 排新单
          </button>
        </div>
      </div>
    </van-popup>

    <!-- Long-Press Quick Action Sheet for Any Calendar Date -->
    <van-popup
      v-model:show="showQuickActionSheet"
      position="bottom"
      teleport="body"
      round
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet space-y-3">
        <div class="sheet-grabber" />
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-[16.5px] font-semibold text-ink tabular-nums">{{ quickActionDate }} 快捷操作</h3>
            <p class="text-[11.5px] text-ink-muted mt-0.5">长按任意日期快速排单、记提醒或标记休息日</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showQuickActionSheet = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            class="w-full px-4 py-3.5 rounded-2xl btn-rose text-white font-semibold text-[14px] flex items-center justify-between pressable"
            @click="quickCreateOrder"
          >
            <span>✨ 新建当日妆造档期</span>
            <span class="text-[11.5px] text-white/90">排新单 ›</span>
          </button>
          <button
            type="button"
            class="w-full px-4 py-3.5 rounded-2xl bg-status-reserved-bg text-status-reserved-text border border-status-reserved-text/15 font-semibold text-[14px] flex items-center justify-between pressable"
            @click="quickCreateReminder"
          >
            <span>🔔 添加当日提醒 / 生日纪念日</span>
            <span class="text-[11.5px] opacity-85">记提醒 ›</span>
          </button>
          <button
            type="button"
            class="w-full px-4 py-3.5 rounded-2xl bg-status-rest-bg text-ink border border-ink-muted/15 font-medium text-[14px] flex items-center justify-between pressable"
            @click="toggleRestDay"
          >
            <span>{{ isQuickDateBlocked ? '☀️ 取消当日休息标记' : '🌙 标记为休息日（不接单）' }}</span>
            <span class="text-[11.5px] text-ink-muted">{{ isQuickDateBlocked ? '恢复可约' : '设为休' }}</span>
          </button>
        </div>
      </div>
    </van-popup>

    <!-- Schedule Poster Modal -->
    <SchedulePosterModal
      v-model:show="showPoster"
      :year="currentYear"
      :month="currentMonth"
      :studio-name="auth.user?.studioName || '嘻嘻化妆室'"
      :share-token="auth.user?.shareToken || ''"
      :orders="currentMonthOrders"
      :blocked-dates="Array.from(blockedDatesSet)"
    />

    <!-- Full-Year Schedule Heatmap & Next-Month Recruitment Copy Modal -->
    <YearHeatmapModal
      v-model:show="showYearHeatmap"
      :current-year="currentYear"
      :current-month="currentMonth"
      @jump-month="onJumpToYearMonth"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import dayjs from 'dayjs';
import { Solar } from 'lunar-javascript';
import { showConfirmDialog, showToast } from 'vant';
import { X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';
import { useDataSyncStore } from '@/stores/dataSync';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { triggerMicroCelebration } from '@/utils/celebration';
import { hapticLight, hapticSuccess } from '@/utils/haptics';
import { statusMeta } from '@/utils/format';

defineOptions({ name: 'CalendarView' });
import {
  formatLunarMonthDay,
  getDayAlmanac,
  reminderOccursOnDate,
  reminderTypeMeta,
  repeatTypeLabel,
} from '@/utils/lunarReminder';
import {
  IconLashEyeClosed,
  IconLashEyeOpen,
  IconPearlPin,
  IconPosterCard,
} from '@/components/icons/BeautyIcons';
import MonthGlassSwitcher from '@/components/MonthGlassSwitcher.vue';
import SchedulePosterModal from '@/components/SchedulePosterModal.vue';
import MorningMissionCard from '@/components/MorningMissionCard.vue';
import YearHeatmapModal from '@/components/YearHeatmapModal.vue';
import type { CalendarReminder, Order } from '@/types';

const lunarCache = new Map<string, { lunarLabel: string; isGoodWedding: boolean }>();

function getCachedLunar(dateStr: string) {
  const hit = lunarCache.get(dateStr);
  if (hit) return hit;
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const solar = Solar.fromYmd(y, m, d);
    const lunar = solar.getLunar();
    const yi: string[] = lunar.getDayYi() || [];
    const isGoodWedding = yi.includes('嫁娶');
    const jieQi = lunar.getJieQi();
    const dayStr = lunar.getDayInChinese();
    const lunarLabel = jieQi || (dayStr === '初一' ? `${lunar.getMonthInChinese()}月` : dayStr);
    const val = { lunarLabel, isGoodWedding };
    lunarCache.set(dateStr, val);
    return val;
  } catch {
    return { lunarLabel: '', isGoodWedding: false };
  }
}

function shortServiceTag(serviceType: string): string {
  const s = serviceType || '';
  if (s.includes('全天')) return '全天';
  if (s.includes('半天')) return '半天';
  if (s.includes('早妆')) return '早妆';
  if (s.includes('领证') || s.includes('轻婚纱')) return '领证';
  if (s.includes('商业') || s.includes('广告') || s.includes('艺人')) return '商拍';
  if (s.includes('试妆')) return '试妆';
  return s.slice(0, 2) || '已排';
}

interface CalendarCell {
  date: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  lunarLabel: string;
  isGoodWedding: boolean;
  tagLabel: string;
  shapeClass: string;
  tileClass: string;
  dayTextClass: string;
  lunarTextClass: string;
  tagTextClass: string;
  hasDualReminder: boolean;
}

const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();
const dataSync = useDataSyncStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

let seenOrdersVer = dataSync.ordersVer;
let seenRemindersVer = dataSync.remindersVer;
let seenBlockedVer = dataSync.blockedVer;

const todayStr = dayjs().format('YYYY-MM-DD');
const currentYear = ref(dayjs().year());
const currentMonth = ref(dayjs().month() + 1);
const selectedDate = ref(todayStr);

const ordersCache = reactive<Record<string, Order[]>>({});
const blockedDatesSet = reactive(new Set<string>());
const reminders = ref<CalendarReminder[]>([]);
const showPoster = ref(false);
const showYearHeatmap = ref(false);
const showDayScheduleSheet = ref(false);

const todayActiveOrders = computed<Order[]>(() => {
  const ym = todayStr.slice(0, 7);
  const list = ordersCache[ym] || [];
  return list.filter((o) => {
    if (o.status === 'CANCELLED') return false;
    const end = o.endDate && o.endDate >= o.serviceDate ? o.endDate : o.serviceDate;
    return todayStr >= o.serviceDate && todayStr <= end;
  });
});

function onJumpToYearMonth(payload: { year: number; month: number }) {
  currentYear.value = payload.year;
  currentMonth.value = payload.month;
  selectedDate.value = `${payload.year}-${String(payload.month).padStart(2, '0')}-01`;
}
const showQuickActionSheet = ref(false);
const quickActionDate = ref(todayStr);
const initialLoading = ref(true);

let longPressTimer: ReturnType<typeof setTimeout> | null = null;
let didLongPress = false;
let lpStartX = 0;
let lpStartY = 0;

const isQuickDateBlocked = computed(() => blockedDatesSet.has(quickActionDate.value));

function clearNativeSelection() {
  try {
    const active = document.activeElement as HTMLElement | null;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      sel.removeAllRanges();
    }
  } catch {
    // ignore
  }
}

function startCellLongPress(dateStr: string, e: TouchEvent) {
  if (e.touches.length !== 1) return;
  cancelCellLongPress();
  clearNativeSelection();
  didLongPress = false;
  lpStartX = e.touches[0].clientX;
  lpStartY = e.touches[0].clientY;
  // Trigger at 350ms so our sheet opens cleanly BEFORE iOS WebKit's ~450ms text-callout threshold
  longPressTimer = setTimeout(() => {
    didLongPress = true;
    openLongPressMenu(dateStr);
  }, 350);
}

function moveCellLongPress(e: TouchEvent) {
  if (!longPressTimer || e.touches.length !== 1) return;
  const dx = Math.abs(e.touches[0].clientX - lpStartX);
  const dy = Math.abs(e.touches[0].clientY - lpStartY);
  if (dx > 10 || dy > 10) {
    cancelCellLongPress();
  }
}

function cancelCellLongPress() {
  if (longPressTimer) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
  clearNativeSelection();
}

function openLongPressMenu(dateStr: string) {
  cancelCellLongPress();
  clearNativeSelection();
  try {
    (document.activeElement as HTMLElement | null)?.blur?.();
    navigator.vibrate?.(12);
  } catch {
    // ignore
  }
  quickActionDate.value = dateStr;
  selectedDate.value = dateStr;
  showQuickActionSheet.value = true;
}

function quickCreateOrder() {
  showQuickActionSheet.value = false;
  router.push({ path: '/orders/new', query: { date: quickActionDate.value } });
}

function quickCreateReminder() {
  showQuickActionSheet.value = false;
  router.push({ path: '/orders/new', query: { date: quickActionDate.value, tab: 'reminder' } });
}

async function toggleRestDay() {
  const dateStr = quickActionDate.value;
  showQuickActionSheet.value = false;
  const wasBlocked = blockedDatesSet.has(dateStr);
  hapticLight();
  if (wasBlocked) {
    blockedDatesSet.delete(dateStr);
  } else {
    blockedDatesSet.add(dateStr);
  }
  try {
    if (wasBlocked) {
      await http.delete(`/calendar/block/${dateStr}`);
      showToast('已取消休息日标记');
    } else {
      await http.post('/calendar/block', { date: dateStr, reason: '休息日' });
      showToast('已标记为休息日 🌙');
    }
    dataSync.bump('blocked');
    seenBlockedVer = dataSync.blockedVer;
  } catch {
    if (wasBlocked) blockedDatesSet.add(dateStr);
    else blockedDatesSet.delete(dateStr);
    showToast('操作失败，请稍后重试');
  }
}

async function loadReminders() {
  try {
    const { data } = await http.get('/reminders');
    reminders.value = data.reminders || [];
  } catch {
    // ignore
  }
}

const ymKey = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

async function loadMonthIntoCache(y: number, m: number) {
  const key = ymKey(y, m);
  try {
    const { data } = await http.get('/calendar/month', { params: { year: y, month: m } });
    ordersCache[key] = data.orders || [];
    if (Array.isArray(data.blockedDates)) {
      const monthFirst = `${key}-01`;
      const monthLast = `${key}-${String(dayjs(monthFirst).daysInMonth()).padStart(2, '0')}`;
      for (const existing of Array.from(blockedDatesSet)) {
        if (existing >= monthFirst && existing <= monthLast) {
          blockedDatesSet.delete(existing);
        }
      }
      for (const b of data.blockedDates) {
        if (b?.date) blockedDatesSet.add(b.date);
      }
    }
  } catch {
    if (!ordersCache[key]) ordersCache[key] = [];
  }
}

async function ensureThreeMonthsLoaded(y: number, m: number, forceAll = false) {
  const base = dayjs(`${ymKey(y, m)}-01`);
  const prev = base.subtract(1, 'month');
  const next = base.add(1, 'month');
  await loadMonthIntoCache(y, m);
  const prevKey = ymKey(prev.year(), prev.month() + 1);
  const nextKey = ymKey(next.year(), next.month() + 1);
  if (forceAll || !ordersCache[prevKey]) loadMonthIntoCache(prev.year(), prev.month() + 1);
  if (forceAll || !ordersCache[nextKey]) loadMonthIntoCache(next.year(), next.month() + 1);
}

watch([currentYear, currentMonth], ([y, m]) => {
  ensureThreeMonthsLoaded(y, m);
});

watch(
  selectedDate,
  (val) => {
    ui.selectedCalendarDate = val;
  },
  { immediate: true }
);

onMounted(async () => {
  document.addEventListener('selectionchange', clearNativeSelection);
  try {
    await Promise.all([
      ensureThreeMonthsLoaded(currentYear.value, currentMonth.value),
      loadReminders(),
    ]);
    seenOrdersVer = dataSync.ordersVer;
    seenRemindersVer = dataSync.remindersVer;
    seenBlockedVer = dataSync.blockedVer;
  } finally {
    initialLoading.value = false;
  }
});

onActivated(() => {
  const needOrders = dataSync.ordersVer !== seenOrdersVer || dataSync.blockedVer !== seenBlockedVer;
  const needReminders = dataSync.remindersVer !== seenRemindersVer;
  if (needOrders) {
    seenOrdersVer = dataSync.ordersVer;
    seenBlockedVer = dataSync.blockedVer;
    void ensureThreeMonthsLoaded(currentYear.value, currentMonth.value, true);
  }
  if (needReminders) {
    seenRemindersVer = dataSync.remindersVer;
    void loadReminders();
  }
});

onBeforeUnmount(() => {
  cancelCellLongPress();
  clearAnimGuard();
  document.removeEventListener('selectionchange', clearNativeSelection);
});

function buildCellsForMonth(y: number, m: number): CalendarCell[] {
  const key = ymKey(y, m);
  const monthOrders = ordersCache[key] || [];
  const first = dayjs(`${key}-01`);
  const dow = first.day();
  const offset = dow === 0 ? 6 : dow - 1;
  const start = first.subtract(offset, 'day');

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const colIdx = i % 7;
    const cur = start.add(i, 'day');
    const dateStr = cur.format('YYYY-MM-DD');
    const inMonth = cur.month() + 1 === m;
    const dayOrders = monthOrders.filter((o) => {
      const end = o.endDate || o.serviceDate;
      return dateStr >= o.serviceDate && dateStr <= end;
    });

    // Check if this date connects left/right as part of a multi-day consecutive booking
    const multiDay = dayOrders.find((o) => o.endDate && o.endDate !== o.serviceDate);
    const connectLeft = Boolean(multiDay && dateStr > multiDay.serviceDate && colIdx > 0);
    const connectRight = Boolean(multiDay && multiDay.endDate && dateStr < multiDay.endDate && colIdx < 6);

    let shapeClass = 'mx-[2px] rounded-[15px]';
    let borderClass = 'border';
    if (connectLeft && connectRight) {
      shapeClass = 'mx-0 rounded-none';
      borderClass = 'border-y border-x-0';
    } else if (connectRight) {
      shapeClass = 'ml-[2px] mr-0 rounded-l-[15px] rounded-r-none';
      borderClass = 'border-y border-l border-r-0';
    } else if (connectLeft) {
      shapeClass = 'ml-0 mr-[2px] rounded-r-[15px] rounded-l-none';
      borderClass = 'border-y border-r border-l-0';
    }

    const dayReminders = reminders.value.filter((r) => reminderOccursOnDate(r, dateStr));

    let tagLabel = '';
    let tileClass = '';
    let dayTextClass = '';
    let lunarTextClass = inMonth ? 'text-ink-muted' : 'text-ink-muted/50';
    let tagTextClass = '';
    let hasDualReminder = false;

    if (dayOrders.length > 0) {
      tagLabel = dayOrders.length >= 2 ? `${dayOrders.length}场` : shortServiceTag(dayOrders[0].serviceType);
      if (inMonth) {
        tileClass = `btn-rose cal-booked-tile text-white`;
        dayTextClass = 'text-white';
        lunarTextClass = 'text-white/95';
        tagTextClass = 'text-white';
      } else {
        tileClass = `cal-adjacent-order ${borderClass}`;
        dayTextClass = 'cal-adj-order-day';
        lunarTextClass = 'cal-adj-order-lunar';
        tagTextClass = 'cal-adj-order-tag';
      }
      hasDualReminder = dayReminders.length > 0;
    } else if (dayReminders.length > 0) {
      tagLabel = dayReminders.length >= 2 ? `${dayReminders.length}提醒` : reminderTypeMeta(dayReminders[0].type).shortTag;
      if (inMonth) {
        tileClass = `cal-reminder-tile text-white`;
        dayTextClass = 'text-white';
        lunarTextClass = 'text-white/95';
        tagTextClass = 'text-white';
      } else {
        tileClass = `cal-adjacent-reminder ${borderClass}`;
        dayTextClass = 'cal-adj-rem-day';
        lunarTextClass = 'cal-adj-rem-lunar';
        tagTextClass = 'cal-adj-rem-tag';
      }
    } else if (blockedDatesSet.has(dateStr)) {
      tagLabel = '休息';
      if (inMonth) {
        tileClass = `bg-status-rest-bg border border-ink-muted/20 text-status-rest-text`;
        dayTextClass = 'text-status-rest-text';
        lunarTextClass = 'text-status-rest-text/85';
        tagTextClass = 'text-status-rest-text';
      } else {
        tileClass = `cal-adjacent-rest ${borderClass}`;
        dayTextClass = 'cal-adj-rest-day';
        lunarTextClass = 'cal-adj-rest-lunar';
        tagTextClass = 'cal-adj-rest-tag';
      }
    } else if (dateStr === todayStr) {
      dayTextClass = ui.themeConfig.calendar.todayDayTextClass || '';
      lunarTextClass = ui.themeConfig.calendar.todayLunarTextClass || 'opacity-80';
    }

    const { lunarLabel, isGoodWedding } = getCachedLunar(dateStr);

    cells.push({
      date: dateStr,
      day: cur.date(),
      inCurrentMonth: inMonth,
      isToday: dateStr === todayStr,
      lunarLabel,
      isGoodWedding,
      tagLabel,
      shapeClass,
      tileClass,
      dayTextClass,
      lunarTextClass,
      tagTextClass,
      hasDualReminder,
    });
  }
  return cells;
}

const threeMonthPanels = computed(() => {
  const curr = dayjs(`${ymKey(currentYear.value, currentMonth.value)}-01`);
  const prev = curr.subtract(1, 'month');
  const next = curr.add(1, 'month');
  return [
    { key: ymKey(prev.year(), prev.month() + 1), cells: buildCellsForMonth(prev.year(), prev.month() + 1) },
    { key: ymKey(curr.year(), curr.month() + 1), cells: buildCellsForMonth(curr.year(), curr.month() + 1) },
    { key: ymKey(next.year(), next.month() + 1), cells: buildCellsForMonth(next.year(), next.month() + 1) },
  ];
});

const currentMonthOrders = computed(() => ordersCache[ymKey(currentYear.value, currentMonth.value)] || []);

const currentPrefix = computed(() => ymKey(currentYear.value, currentMonth.value));
const monthOrderCount = computed(
  () => currentMonthOrders.value.filter((o) => o.serviceDate.startsWith(currentPrefix.value)).length
);
const monthPendingBalance = computed(() =>
  currentMonthOrders.value
    .filter((o) => o.serviceDate.startsWith(currentPrefix.value))
    .reduce((sum, o) => sum + (o.balanceDue || 0), 0)
);
const freeAuspiciousCount = computed(
  () =>
    threeMonthPanels.value[1].cells.filter(
      (c) => c.inCurrentMonth && c.isGoodWedding && !c.tagLabel
    ).length
);

const selectedDayOrders = computed(() =>
  currentMonthOrders.value.filter((o) => {
    const end = o.endDate || o.serviceDate;
    return selectedDate.value >= o.serviceDate && selectedDate.value <= end;
  })
);

const selectedDayReminders = computed(() =>
  reminders.value.filter((r) => reminderOccursOnDate(r, selectedDate.value))
);

const selectedAlmanac = computed(() => getDayAlmanac(selectedDate.value));

const selectedDateHeading = computed(() => {
  const d = dayjs(selectedDate.value);
  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const prefix = selectedDate.value === todayStr ? '今天 · ' : '';
  return `${prefix}${d.month() + 1}月${d.date()}日 ${weekNames[d.day()]}`;
});

// Pure Pixel GPU-Composited 120fps Carousel Physics (Zero layout reads in touchmove, zero child bubbling)
const viewportRef = ref<HTMLElement | null>(null);
const trackRef = ref<HTMLElement | null>(null);
let startX = 0;
let startY = 0;
let startTime = 0;
let cachedPanelW = 340;
let draggingHorizontal: boolean | null = null;
let pendingDelta = 0;
let isAnimating = false;

const SILKY_EASE = 'transform 440ms cubic-bezier(0.22, 1, 0.36, 1)';

function resetTrackInstant() {
  if (!trackRef.value) return;
  trackRef.value.style.transition = 'none';
  trackRef.value.style.transform = 'translate3d(-33.333333%, 0, 0)';
}

function onTouchStart(e: TouchEvent) {
  if (isAnimating || !trackRef.value || !viewportRef.value) return;
  cachedPanelW = viewportRef.value.offsetWidth || 340;
  startX = e.touches[0].clientX;
  startY = e.touches[0].clientY;
  startTime = performance.now();
  draggingHorizontal = null;
  trackRef.value.style.transition = 'none';
}

function onTouchMove(e: TouchEvent) {
  if (isAnimating || !trackRef.value) return;
  const dx = e.touches[0].clientX - startX;
  const dy = e.touches[0].clientY - startY;

  if (draggingHorizontal === null) {
    if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
    draggingHorizontal = Math.abs(dx) > Math.abs(dy);
  }

  if (draggingHorizontal) {
    if (e.cancelable) e.preventDefault();
    const clampedDx = Math.max(-cachedPanelW, Math.min(cachedPanelW, dx));
    trackRef.value.style.transform = `translate3d(${-cachedPanelW + clampedDx}px, 0, 0)`;
  }
}

let animSafetyTimer: ReturnType<typeof setTimeout> | null = null;

function clearAnimGuard() {
  if (animSafetyTimer) {
    clearTimeout(animSafetyTimer);
    animSafetyTimer = null;
  }
}

function scheduleAnimGuard() {
  clearAnimGuard();
  animSafetyTimer = setTimeout(() => {
    animSafetyTimer = null;
    if (isAnimating) finishTrackTransition();
  }, 520);
}

function finishTrackTransition() {
  clearAnimGuard();
  if (!isAnimating) return;
  isAnimating = false;
  if (pendingDelta !== 0) {
    const next = dayjs(`${ymKey(currentYear.value, currentMonth.value)}-01`).add(pendingDelta, 'month');
    currentYear.value = next.year();
    currentMonth.value = next.month() + 1;
    const nextYm = ymKey(next.year(), next.month() + 1);
    selectedDate.value = nextYm === todayStr.slice(0, 7) ? todayStr : `${nextYm}-01`;
    pendingDelta = 0;
  }
  requestAnimationFrame(resetTrackInstant);
}

function onTouchEnd(e: TouchEvent) {
  if (isAnimating || !trackRef.value || !draggingHorizontal) {
    draggingHorizontal = null;
    return;
  }
  const dx = e.changedTouches[0].clientX - startX;
  const elapsed = Math.max(1, performance.now() - startTime);
  const velocity = Math.abs(dx) / elapsed;
  const shouldFlip = Math.abs(dx) > cachedPanelW * 0.20 || (Math.abs(dx) > 24 && velocity > 0.30);

  // If user dragged back near 0 without crossing threshold, snap instantly (avoids transitionend never firing!)
  if (!shouldFlip && Math.abs(dx) < 2) {
    draggingHorizontal = null;
    resetTrackInstant();
    return;
  }

  trackRef.value.style.transition = SILKY_EASE;
  if (shouldFlip) {
    isAnimating = true;
    pendingDelta = dx < 0 ? 1 : -1;
    const targetX = pendingDelta > 0 ? -cachedPanelW * 2 : 0;
    trackRef.value.style.transform = `translate3d(${targetX}px, 0, 0)`;
    scheduleAnimGuard();
  } else {
    isAnimating = true;
    pendingDelta = 0;
    trackRef.value.style.transform = `translate3d(${-cachedPanelW}px, 0, 0)`;
    scheduleAnimGuard();
  }
  draggingHorizontal = null;
}

function onTrackTransitionEnd(e: TransitionEvent) {
  // Ignore any bubbled transition events from child nodes!
  if (e.target !== trackRef.value || !isAnimating) return;
  finishTrackTransition();
}

function selectDate(dateStr: string) {
  if (isAnimating) return;
  if (didLongPress) {
    didLongPress = false;
    return;
  }
  const d = dayjs(dateStr);
  if (d.year() !== currentYear.value || d.month() + 1 !== currentMonth.value) {
    currentYear.value = d.year();
    currentMonth.value = d.month() + 1;
  }
  selectedDate.value = dateStr;

  const key = ymKey(d.year(), d.month() + 1);
  const list = ordersCache[key] || [];
  const hasTasks = list.some((o) => {
    const end = o.endDate || o.serviceDate;
    return dateStr >= o.serviceDate && dateStr <= end;
  });
  const hasReminders = reminders.value.some((r) => reminderOccursOnDate(r, dateStr));
  if (hasTasks || hasReminders) {
    showDayScheduleSheet.value = true;
  }
}

function openOrderDetailFromSheet(id: string) {
  showDayScheduleSheet.value = false;
  router.push(`/orders/${id}`);
}

function editOrderFromSheet(id: string) {
  showDayScheduleSheet.value = false;
  router.push(`/orders/${id}/edit`);
}

function createOrderOnSelectedDate() {
  showDayScheduleSheet.value = false;
  router.push({ path: '/orders/new', query: { date: selectedDate.value } });
}

function createReminderOnSelectedDate() {
  showDayScheduleSheet.value = false;
  router.push({ path: '/orders/new', query: { date: selectedDate.value, tab: 'reminder' } });
}

function editReminderFromSheet(id: string) {
  showDayScheduleSheet.value = false;
  router.push({ path: '/orders/new', query: { date: selectedDate.value, tab: 'reminder', reminderId: id } });
}

async function quickSettleCalendarOrder(order: Order) {
  const settleAmt = order.balanceDue;
  if (!settleAmt || settleAmt <= 0) return;
  const backup = { depositPaid: order.depositPaid, balanceDue: order.balanceDue, status: order.status };
  for (const k of Object.keys(ordersCache)) {
    for (const o of ordersCache[k] || []) {
      if (o.id === order.id) {
        o.depositPaid += settleAmt;
        o.balanceDue = 0;
        o.status = 'SETTLED';
      }
    }
  }
  try {
    await http.post(`/orders/${order.id}/payments`, {
      amount: settleAmt,
      type: 'BALANCE',
      channel: 'WECHAT',
      note: '日历左滑一键结清尾款',
    });
    hapticSuccess();
    triggerMicroCelebration(ui.themeConfig.swatches);
    showToast('尾款已结清 ✨');
    dataSync.bump('orders', 'finance');
    seenOrdersVer = dataSync.ordersVer;
  } catch {
    for (const k of Object.keys(ordersCache)) {
      for (const o of ordersCache[k] || []) {
        if (o.id === order.id) Object.assign(o, backup);
      }
    }
    showToast('结清失败，已回滚');
  }
}

async function deleteCalendarReminder(rem: CalendarReminder) {
  try {
    await showConfirmDialog({
      title: '移入回收站',
      message: `确认删除「${rem.title}」吗？（可在回收站保留 30 天）`,
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/reminders/${rem.id}`);
    reminders.value = reminders.value.filter((r) => r.id !== rem.id);
    dataSync.bump('reminders');
    seenRemindersVer = dataSync.remindersVer;
    if (selectedDayOrders.value.length === 0 && selectedDayReminders.value.length === 0) {
      showDayScheduleSheet.value = false;
    }
    showToast('已移入 30 天回收站');
  } catch {
    // cancelled
  }
}

async function deleteCalendarOrder(order: Order) {
  try {
    await showConfirmDialog({
      title: '移入回收站',
      message: `确认删除「${order.clientName} · ${order.serviceType}」吗？（可在回收站保留 30 天）`,
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await http.delete(`/orders/${order.id}`);
    // Clear deleted order across ALL cached months (handles multi-day & adjacent-month panels)
    for (const k of Object.keys(ordersCache)) {
      ordersCache[k] = (ordersCache[k] || []).filter((o) => o.id !== order.id);
    }
    dataSync.bump('orders', 'finance');
    seenOrdersVer = dataSync.ordersVer;
    if (selectedDayOrders.value.length === 0 && selectedDayReminders.value.length === 0) {
      showDayScheduleSheet.value = false;
    }
    showToast('已移入 30 天回收站');
  } catch {
    // cancelled
  }
}

function jumpToToday() {
  if (isAnimating) finishTrackTransition();
  const now = dayjs();
  currentYear.value = now.year();
  currentMonth.value = now.month() + 1;
  selectedDate.value = todayStr;
}

function onMonthStep({ year: y, month: m, delta }: { year: number; month: number; delta: number }) {
  if (isAnimating) {
    finishTrackTransition();
  }
  if (trackRef.value && viewportRef.value) {
    cachedPanelW = viewportRef.value.offsetWidth || 340;
    trackRef.value.style.transition = 'none';
    trackRef.value.style.transform = `translate3d(${-cachedPanelW}px, 0, 0)`;
    // Force single-frame commit then glide with 440ms quintic ease-out
    void trackRef.value.offsetWidth;
    isAnimating = true;
    pendingDelta = delta;
    trackRef.value.style.transition = SILKY_EASE;
    trackRef.value.style.transform = `translate3d(${delta > 0 ? -cachedPanelW * 2 : 0}px, 0, 0)`;
    scheduleAnimGuard();
    return;
  }
  currentYear.value = y;
  currentMonth.value = m;
  const nextYm = ymKey(y, m);
  selectedDate.value = nextYm === todayStr.slice(0, 7) ? todayStr : `${nextYm}-01`;
}
</script>

<style scoped>
.cal-booked-tile {
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.16);
}
.cal-reminder-tile {
  background: linear-gradient(155deg, #E29438 0%, #C66F1B 100%);
  box-shadow: 0 5px 14px -4px rgba(198, 111, 27, 0.46);
  text-shadow: 0 1px 2px rgba(96, 44, 6, 0.22);
}

/* Prev/Next-Month Schedule Tiles — Token-Driven Across ALL 10 Themes! */
.cal-adjacent-order {
  background: linear-gradient(155deg, rgb(var(--c-brand-soft) / 0.96) 0%, rgb(var(--c-brand-light) / 0.52) 100%);
  border-style: dashed;
  border-color: rgb(var(--c-brand) / 0.44);
}
.cal-adj-order-day {
  color: rgb(var(--c-brand-deep));
}
.cal-adj-order-lunar {
  color: rgb(var(--c-brand-deep) / 0.80);
}
.cal-adj-order-tag {
  color: rgb(var(--c-brand-deep));
}

.cal-adjacent-reminder {
  background: linear-gradient(155deg, #FDF6E9 0%, #F8EBD4 100%);
  border-style: dashed;
  border-color: rgba(212, 146, 68, 0.55);
}
.cal-adj-rem-day {
  color: #8F5419;
}
.cal-adj-rem-lunar {
  color: #A8743A;
}
.cal-adj-rem-tag {
  color: #B86719;
}

.cal-adjacent-rest {
  background: rgb(var(--c-status-rest-bg) / 0.9);
  border-style: dashed;
  border-color: rgb(var(--c-ink-muted) / 0.42);
}
.cal-adj-rest-day,
.cal-adj-rest-tag {
  color: rgb(var(--c-status-rest-text));
}
.cal-adj-rest-lunar {
  color: rgb(var(--c-ink-muted));
}

/* Dark-Surface Prev/Next-Month Schedule Tiles (Covers dark, forest, christmas, cny cleanly!) */
.is-dark-surface .cal-adjacent-order {
  background: linear-gradient(155deg, rgb(var(--c-brand-soft) / 0.94) 0%, rgb(var(--c-surface) / 0.96) 100%);
  border-style: dashed;
  border-color: rgb(var(--c-brand-deep) / 0.55);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
.is-dark-surface .cal-adj-order-day {
  color: rgb(var(--c-ink));
}
.is-dark-surface .cal-adj-order-lunar {
  color: rgb(var(--c-brand-deep) / 0.80);
}
.is-dark-surface .cal-adj-order-tag {
  color: rgb(var(--c-brand-deep));
}
.is-dark-surface .cal-adjacent-reminder {
  background: linear-gradient(155deg, rgba(64, 49, 34, 0.92) 0%, rgba(46, 36, 28, 0.94) 100%);
  border-style: dashed;
  border-color: rgba(242, 198, 128, 0.56);
}
.is-dark-surface .cal-adj-rem-day {
  color: #FDE9C6;
}
.is-dark-surface .cal-adj-rem-lunar {
  color: #D8BE95;
}
.is-dark-surface .cal-adj-rem-tag {
  color: #F6C574;
}
.is-dark-surface .cal-adjacent-rest {
  background: rgb(var(--c-status-rest-bg) / 0.86);
  border-style: dashed;
  border-color: rgb(var(--c-ink-muted) / 0.36);
}

/* Signature Spruce-Gold Contrast for Midnight Christmas & Warm Parchment-Crimson for Festive CNY */
.is-christmas .cal-adjacent-order {
  background: linear-gradient(155deg, rgba(34, 58, 66, 0.92) 0%, rgba(25, 42, 52, 0.94) 100%);
  border-color: rgba(235, 191, 124, 0.62);
}
.is-cny .cal-adjacent-order {
  background: linear-gradient(155deg, #FDE9DC 0%, #FCE0CE 100%);
  border-color: rgba(224, 154, 72, 0.72);
}
.cal-no-callout,
.cal-no-callout :deep(*:not(input):not(textarea)) {
  -webkit-touch-callout: none !important;
  -webkit-user-select: none !important;
  -khtml-user-select: none !important;
  user-select: none !important;
  -webkit-tap-highlight-color: transparent !important;
  -webkit-user-drag: none !important;
}
.cal-no-callout :deep(::selection) {
  background: transparent !important;
  color: inherit !important;
}
.cal-viewport {
  touch-action: pan-y;
}
.cal-track {
  will-change: transform;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.cal-panel {
  contain: layout paint;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
</style>
