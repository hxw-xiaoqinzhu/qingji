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
      <h1 v-if="isEdit" class="text-[17px] font-semibold text-ink">编辑妆造行程</h1>
      <h1 v-else-if="editingReminderId" class="text-[17px] font-semibold text-ink">编辑提醒事项</h1>
      <div
        v-else
        class="inline-flex bg-white/85 p-0.5 rounded-full border border-white/95 text-[13px] font-medium"
      >
        <button
          type="button"
          class="px-4 h-[30px] rounded-full transition-colors"
          :class="activeTab === 'order' ? 'bg-brand text-white' : 'text-ink-secondary'"
          @click="activeTab = 'order'"
        >
          排单预约
        </button>
        <button
          type="button"
          class="px-4 h-[30px] rounded-full transition-colors"
          :class="activeTab === 'reminder' ? 'bg-brand text-white' : 'text-ink-secondary'"
          @click="activeTab = 'reminder'"
        >
          记提醒
        </button>
      </div>
      <div class="w-[34px]" />
    </header>

    <!-- Scrollable Form Body -->
    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-6" @scroll.passive="onPaneScroll">
      <!-- TAB 2: Personal Reminder Form -->
      <div v-if="activeTab === 'reminder'" class="space-y-4">
        <section class="card-soft p-4 space-y-4 relative overflow-hidden">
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
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
            />
          </template>
          <template v-else-if="ui.isStarlight">
            <img
              src="/themes/starlight/card-soft-scene.jpg?v=2"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
            />
          </template>
          <div class="relative z-10 space-y-4">
          <!-- Reminder Category Selector (Task / Birthday / Anniversary) -->
          <div>
            <label class="block text-[12px] text-ink-secondary mb-2 font-medium">提醒类型</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="rt in reminderTypes"
                :key="rt.value"
                type="button"
                class="h-[36px] rounded-2xl text-[12.5px] font-medium transition-colors pressable"
                :class="
                  reminderForm.type === rt.value
                    ? 'bg-brand text-white'
                    : 'bg-[#FAF2F5] text-ink-secondary'
                "
                @click="selectReminderType(rt.value)"
              >
                {{ rt.label }}
              </button>
            </div>
          </div>

          <!-- Custom Manual Title -->
          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">事项标题 *</label>
            <input
              v-model.trim="reminderForm.title"
              type="text"
              maxlength="40"
              :placeholder="reminderTitlePlaceholder"
              class="w-full input-silk px-3.5 h-[44px]"
            />
          </div>

          <!-- Calendar Type: Solar vs Lunar -->
          <div>
            <label class="block text-[12px] text-ink-secondary mb-2 font-medium">日期历法</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="h-[38px] rounded-2xl text-[13px] font-medium transition-colors pressable"
                :class="
                  reminderForm.calendarType === 'SOLAR'
                    ? 'bg-brand text-white'
                    : 'bg-[#FAF2F5] text-ink-secondary'
                "
                @click="switchReminderCalendar('SOLAR')"
              >
                新历（公历）
              </button>
              <button
                type="button"
                class="h-[38px] rounded-2xl text-[13px] font-medium transition-colors pressable"
                :class="
                  reminderForm.calendarType === 'LUNAR'
                    ? 'bg-brand text-white'
                    : 'bg-[#FAF2F5] text-ink-secondary'
                "
                @click="switchReminderCalendar('LUNAR')"
              >
                农历（自动换算）
              </button>
            </div>
          </div>

          <!-- Solar Date Picker -->
          <div v-if="reminderForm.calendarType === 'SOLAR'">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">选择新历日期 *</label>
            <label class="relative flex items-center justify-between input-silk px-3.5 h-[44px] cursor-pointer">
              <span class="text-[14px] font-medium text-ink tabular-nums">
                {{ formatDisplayDate(reminderForm.solarDate) }}
              </span>
              <IconTabCalendar :size="16" class="text-brand shrink-0" />
              <input
                v-model="reminderForm.solarDate"
                type="date"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
            <p class="text-[11.5px] text-ink-muted mt-1.5 pl-0.5">
              对应农历：{{ solarDateLunarPreview }}
            </p>
          </div>

          <!-- Lunar Month & Day Picker -->
          <div v-else>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">选择农历月日 *</label>
            <div class="grid grid-cols-2 gap-2.5">
              <select
                v-model.number="reminderForm.lunarMonth"
                class="w-full input-silk px-3.5 h-[44px] bg-[#FAF4F6] text-[14px] font-medium text-ink"
              >
                <option v-for="(mName, idx) in LUNAR_MONTH_NAMES" :key="mName" :value="idx + 1">
                  {{ mName }}
                </option>
              </select>
              <select
                v-model.number="reminderForm.lunarDay"
                class="w-full input-silk px-3.5 h-[44px] bg-[#FAF4F6] text-[14px] font-medium text-ink"
              >
                <option v-for="(dName, idx) in LUNAR_DAY_NAMES" :key="dName" :value="idx + 1">
                  {{ dName }}
                </option>
              </select>
            </div>
            <p class="text-[11.5px] text-[#A46B7D] mt-1.5 pl-0.5 tabular-nums">
              {{ dayjs().year() }} 年对应新历：{{ lunarDateSolarPreview }}（每年自动换算）
            </p>
          </div>

          <!-- Repeat Frequency -->
          <div>
            <label class="block text-[12px] text-ink-secondary mb-2 font-medium">重复周期</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="r in repeatOptions"
                :key="r.value"
                type="button"
                class="h-[36px] rounded-2xl text-[12.5px] font-medium transition-colors pressable"
                :class="
                  reminderForm.repeatType === r.value
                    ? 'bg-brand text-white'
                    : 'bg-[#FAF2F5] text-ink-secondary'
                "
                @click="reminderForm.repeatType = r.value"
              >
                {{ r.label }}
              </button>
            </div>
          </div>

          <!-- Optional Remind Time (iOS-safe left-aligned & vertically centered) -->
          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">提醒时间（选填）</label>
            <label class="relative flex items-center justify-between input-silk px-3.5 h-[44px] cursor-pointer">
              <span
                class="text-[14px] font-medium tabular-nums leading-none"
                :class="reminderForm.remindTime ? 'text-ink' : 'text-ink-muted'"
              >
                {{ reminderForm.remindTime || '选择提醒时间' }}
              </span>
              <Clock class="w-4 h-4 text-brand shrink-0" />
              <input
                v-model="reminderForm.remindTime"
                type="time"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
          </div>

          <!-- Optional Note -->
          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">备注说明（选填）</label>
            <textarea
              v-model.trim="reminderForm.note"
              rows="3"
              placeholder="如：提前买礼物、订花、约闺蜜吃晚饭..."
              class="w-full input-silk px-3.5 py-3 min-h-[82px] leading-relaxed"
            />
          </div>
          </div>
        </section>
      </div>

      <!-- TAB 1: Makeup Order Booking Form -->
      <div v-else class="relative">
        <Transition name="skeleton-dissolve">
          <div v-if="loadingOrder" class="absolute inset-0 z-20 space-y-4 pointer-events-none">
            <div class="card-soft p-4 space-y-4">
              <div class="skeleton-box h-4 w-28 rounded-lg" />
              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1.5">
                  <div class="skeleton-box h-3 w-16 rounded-full" />
                  <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
                </div>
                <div class="space-y-1.5">
                  <div class="skeleton-box h-3 w-16 rounded-full" />
                  <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1.5">
                  <div class="skeleton-box h-3 w-16 rounded-full" />
                  <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
                </div>
                <div class="space-y-1.5">
                  <div class="skeleton-box h-3 w-16 rounded-full" />
                  <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1.5">
                  <div class="skeleton-box h-3 w-20 rounded-full" />
                  <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
                </div>
                <div class="space-y-1.5">
                  <div class="skeleton-box h-3 w-16 rounded-full" />
                  <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
                </div>
              </div>
              <div class="space-y-1.5">
                <div class="skeleton-box h-3 w-16 rounded-full" />
                <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
              </div>
              <div class="space-y-1.5">
                <div class="skeleton-box h-3 w-24 rounded-full" />
                <div class="skeleton-box h-[42px] w-full rounded-[11px]" />
              </div>
              <div class="skeleton-box h-[68px] w-full rounded-[18px]" />
            </div>
          </div>
        </Transition>

        <div class="space-y-4" :class="loadingOrder ? 'opacity-0' : 'opacity-100 transition-opacity duration-200'">
      <!-- Smart WeChat Chat Snippet Parser -->
      <section
        v-if="!isEdit"
        class="card-soft overflow-hidden relative"
        :style="ui.themeConfig.highlightCardStyle"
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
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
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
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-90"
          />
        </template>
        <button
          type="button"
          class="relative z-10 w-full px-4 py-3.5 flex items-center justify-between text-left"
          @click="showWechatParser = !showWechatParser"
        >
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl btn-rose flex items-center justify-center text-white shrink-0">
              <IconMagicWand :size="17" />
            </div>
            <div>
              <div class="text-[14px] font-semibold text-ink">粘贴微信聊天记录 · 智能填单</div>
              <div class="text-[11px] text-ink-muted">自动提取日期、时间、酒店、新娘姓名与电话</div>
            </div>
          </div>
          <ChevronDown
            class="w-4 h-4 text-brand transition-transform duration-200 shrink-0"
            :class="showWechatParser ? 'rotate-180' : ''"
          />
        </button>

        <div class="accordion-shell relative z-10" :class="{ 'is-open': showWechatParser }">
          <div class="accordion-inner">
            <div class="px-4 pb-4 space-y-2.5">
              <textarea
                v-model="wechatText"
                rows="3"
                placeholder="粘贴微信预约消息，如：11月30日早上5点半 柏悦酒店1808 新娘沈清梨 13988776655 全天跟妆"
                class="w-full input-silk !bg-white p-3.5"
              />
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="btn-unified btn-glass text-[12px]"
                  @click="fillSampleWechat"
                >
                  填入示例试试
                </button>
                <button
                  type="button"
                  class="btn-unified flex-1 btn-rose text-white text-[13px]"
                  @click="applyWechatParse"
                >
                  智能识别并填入
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Core Required Section -->
      <section class="card-soft p-4 space-y-4 relative overflow-hidden">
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
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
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
        <div class="relative z-10 space-y-4">
        <div class="flex items-center gap-1.5 text-[13px] font-semibold text-brand-deep">
          <IconTabItinerary :size="16" class="text-brand" />
          <span>核心预约信息</span>
        </div>

        <!-- iOS-Safe Custom Date Overlay Inputs -->
        <div class="grid grid-cols-2 gap-3">
          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">服务日期 *</label>
            <label class="relative flex items-center justify-between input-silk px-3.5 h-[42px] cursor-pointer">
              <span class="text-[14px] font-medium text-ink tabular-nums truncate">
                {{ formatDisplayDate(form.serviceDate) }}
              </span>
              <IconTabCalendar :size="15" class="text-brand shrink-0 ml-1" />
              <input
                v-model="form.serviceDate"
                type="date"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
          </div>

          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">跨天结束日</label>
            <label class="relative flex items-center justify-between input-silk px-3.5 h-[42px] cursor-pointer">
              <span
                class="text-[14px] tabular-nums truncate"
                :class="form.endDate ? 'font-medium text-ink' : 'text-ink-muted'"
              >
                {{ form.endDate ? formatDisplayDate(form.endDate) : '单日不跨天' }}
              </span>
              <button
                v-if="form.endDate"
                type="button"
                class="relative z-10 text-ink-muted p-0.5"
                @click.prevent="form.endDate = ''"
              >
                <X class="w-3.5 h-3.5" />
              </button>
              <IconTabCalendar v-else :size="14" class="text-ink-muted/70 shrink-0 ml-1" />
              <input
                v-model="form.endDate"
                type="date"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
          </div>
        </div>

        <!-- iOS-Safe Custom Time Overlay Inputs -->
        <div class="grid grid-cols-2 gap-3">
          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">开始时间</label>
            <label class="relative flex items-center justify-between input-silk px-3.5 h-[42px] cursor-pointer">
              <span class="text-[14.5px] font-semibold text-ink tabular-nums">{{ form.startTime }}</span>
              <ChevronDown class="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <input
                v-model="form.startTime"
                type="time"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
          </div>

          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">预计结束</label>
            <label class="relative flex items-center justify-between input-silk px-3.5 h-[42px] cursor-pointer">
              <span class="text-[14.5px] font-semibold text-ink tabular-nums">{{ form.endTime }}</span>
              <ChevronDown class="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <input
                v-model="form.endTime"
                type="time"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
          </div>
        </div>

        <!-- Live Pre-Flight Conflict & Rest-Day Banner (Theme-Adaptive High-Contrast Card) -->
        <div
          v-if="liveConflicts.length > 0 || liveBlockedDates.length > 0"
          class="schedule-alert-card space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="schedule-alert-icon w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0">
                <AlertTriangle class="w-3.5 h-3.5" />
              </span>
              <span class="schedule-alert-title text-[13px] font-semibold truncate">
                {{
                  liveConflicts.length > 0 && liveBlockedDates.length > 0
                    ? '档期紧凑 & 休息日提醒'
                    : liveConflicts.length > 0
                      ? '档期紧凑提醒'
                      : '休息日排单提醒'
                }}
              </span>
            </div>
            <span class="schedule-alert-chip shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10.5px] font-semibold">
              {{ liveConflicts.length > 0 ? `${liveConflicts.length} 处冲突` : '已设休息' }}
            </span>
          </div>

          <div v-if="liveBlockedDates.length > 0" class="flex items-start gap-2 text-[12px] leading-snug schedule-alert-text">
            <Moon class="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-90" />
            <span>
              <strong class="schedule-alert-title font-semibold">{{ liveBlockedDates.map((b) => b.date).join('、') }}</strong>
              已标记为休息日，保存时请确认是否仍需接单
            </span>
          </div>

          <div v-if="liveConflicts.length > 0" class="space-y-1.5">
            <div
              v-for="(c, ci) in liveConflicts"
              :key="ci"
              class="rounded-xl px-2.5 py-2 flex items-start justify-between gap-2"
              style="background: var(--t-warn-chip-bg); border: 1px solid var(--t-warn-chip-border);"
            >
              <div class="min-w-0">
                <div class="text-[12.5px] font-semibold schedule-alert-title leading-snug truncate">
                  {{ c.clientName }}
                  <span class="font-medium opacity-85 tabular-nums ml-1">{{ c.serviceDate }}</span>
                </div>
                <div class="text-[11.5px] schedule-alert-text tabular-nums mt-0.5">
                  {{ c.startTime }} - {{ c.endTime }}
                </div>
              </div>
              <span class="schedule-alert-icon shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10.5px] font-semibold self-center">
                {{ c.reason }}
              </span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">新娘/客户姓名 *</label>
            <input
              v-model.trim="form.clientName"
              type="text"
              placeholder="如：林知夏"
              class="w-full input-silk px-3.5 h-[42px]"
            />
          </div>
          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">联系电话</label>
            <input
              v-model.trim="form.clientPhone"
              type="tel"
              placeholder="选填"
              class="w-full input-silk px-3.5 h-[42px] tabular-nums"
            />
          </div>
        </div>

        <!-- Manual Makeup Style Input + Optional Clean Picker from Package Library -->
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-[12px] text-ink-secondary font-medium">妆型名称</label>
            <button
              v-if="packages.length > 0"
              type="button"
              class="text-[11.5px] font-medium text-[#A46B7D] pressable"
              @click="showPackagePicker = true"
            >
              从报价套餐库选 &rsaquo;
            </button>
          </div>
          <input
            v-model.trim="form.serviceType"
            type="text"
            placeholder="请输入妆型名称，如：新娘全天跟妆"
            class="w-full input-silk px-3.5 h-[42px]"
          />
        </div>

        <div>
          <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">出妆酒店 / 详细地址</label>
          <input
            v-model.trim="form.location"
            type="text"
            placeholder="如：柏悦酒店 28层 湖景套房"
            class="w-full input-silk px-3.5 h-[42px]"
          />
        </div>

        <!-- Client Acquisition Source Quick Chips (Feeds Channel ROI Analytics) -->
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-[12px] text-ink-secondary font-medium">客源渠道（用于账本 ROI 统计）</label>
            <span v-if="form.clientSource" class="text-[11px] text-brand-deep font-medium">{{ form.clientSource }}</span>
          </div>
          <div class="flex flex-wrap gap-1.5 mb-2">
            <button
              v-for="src in clientSourcePresets"
              :key="src"
              type="button"
              class="px-2.5 h-7 rounded-full text-[11.5px] font-medium pressable transition-colors"
              :class="form.clientSource === src ? 'bg-brand text-white' : 'bg-brand-soft/80 text-ink-secondary'"
              @click="form.clientSource = form.clientSource === src ? '' : src"
            >
              {{ src }}
            </button>
          </div>
          <input
            v-model.trim="form.clientSource"
            type="text"
            maxlength="40"
            placeholder="或手动输入渠道，如：XX婚庆、闺蜜推荐"
            class="w-full input-silk px-3.5 h-[38px] text-[13px]"
          />
        </div>

        <div class="grid grid-cols-2 gap-3 pt-0.5">
          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">套餐基础价</label>
            <div class="input-affix-wrap">
              <span class="input-affix-unit mr-1.5">¥</span>
              <input
                v-model.number="form.basePrice"
                type="number"
                inputmode="decimal"
                placeholder="0"
                class="font-semibold tabular-nums"
              />
            </div>
          </div>
          <div class="min-w-0">
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">已收定金</label>
            <div class="input-affix-wrap">
              <span class="input-affix-unit mr-1.5">¥</span>
              <input
                v-model.number="form.depositPaid"
                type="number"
                inputmode="decimal"
                placeholder="0"
                class="text-status-locked-text font-semibold tabular-nums"
              />
            </div>
          </div>
        </div>

        <div
          class="rounded-[18px] p-3.5 flex items-center justify-between tabular-nums relative overflow-hidden"
          :style="ui.themeConfig.summaryStripStyle"
        >
          <template v-if="ui.isChristmas">
            <img
              src="/themes/christmas/night-gifts-hero.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.18]"
            />
            <div
              class="pointer-events-none absolute inset-0"
              style="background: linear-gradient(90deg, rgba(28, 24, 36, 0.85) 0%, rgba(28, 24, 36, 0.48) 50%, rgba(28, 24, 36, 0.82) 100%);"
            />
          </template>
          <template v-else-if="ui.isCny">
            <img
              src="/themes/cny/cloud-corner.png"
              alt=""
              class="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-[96px] opacity-35"
            />
          </template>
          <div class="relative z-10">
            <span class="text-[11px] text-ink-secondary block">订单总额</span>
            <span class="text-[17px] font-semibold text-ink">¥{{ computedTotal }}</span>
          </div>
          <div class="relative z-10 text-right">
            <span class="text-[11px] text-ink-secondary block">待收尾款</span>
            <span class="text-[17px] font-semibold text-brand-deep">¥{{ computedBalance }}</span>
          </div>
        </div>
        </div>
      </section>

      <!-- Progressive Disclosure: Professional Details -->
      <section class="card-soft overflow-hidden relative">
        <img
          v-if="ui.isChristmas"
          src="/themes/christmas/night-gifts-square.jpg"
          alt=""
          class="pointer-events-none absolute right-0 top-0 h-[76px] w-[112px] object-cover opacity-26"
          style="mask-image: linear-gradient(90deg, transparent 0%, black 65%); -webkit-mask-image: linear-gradient(90deg, transparent 0%, black 65%);"
        />
        <img
          v-else-if="ui.isCny"
          src="/themes/cny/cloud-corner.png"
          alt=""
          class="pointer-events-none absolute -bottom-2 right-0 w-[86px] opacity-35 -scale-x-100"
        />
        <button
          type="button"
          class="relative z-10 w-full px-4 py-4 flex items-center justify-between text-left"
          @click="showAdvanced = !showAdvanced"
        >
          <div>
            <div class="text-[14px] font-semibold text-ink">展开更多专业细节</div>
            <div class="text-[11px] text-ink-muted mt-0.5">妈妈妆增项、车程倒推、助理费、肤质禁忌与参考图</div>
          </div>
          <ChevronDown
            class="w-4 h-4 text-brand shrink-0 ml-2 transition-transform duration-200"
            :class="showAdvanced ? 'rotate-180' : ''"
          />
        </button>

        <div class="accordion-shell" :class="{ 'is-open': showAdvanced }">
          <div class="accordion-inner">
            <div class="px-4 pb-5 space-y-4">
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="text-[12px] text-ink-secondary font-medium">增项明细（妈妈妆 / 伴娘妆 / 早起费）</label>
              <button type="button" class="text-[12px] text-brand font-medium pressable" @click="addExtraItem()">
                + 自定义增项
              </button>
            </div>
            <div v-if="extraPackages.length" class="flex flex-wrap gap-1.5 mb-2.5">
              <button
                v-for="ep in extraPackages"
                :key="ep.id"
                type="button"
                class="pressable px-3 py-1 rounded-full bg-brand-soft text-[11px] text-brand-deep font-medium tabular-nums"
                @click="addExtraItem(ep.name, ep.price)"
              >
                + {{ ep.name }} ¥{{ ep.price }}
              </button>
            </div>
            <div v-for="(item, idx) in form.extraItems" :key="idx" class="flex items-center gap-2 mb-2">
              <input v-model.trim="item.name" type="text" placeholder="增项名称" class="flex-1 input-silk px-3 h-[38px]" />
              <div class="input-affix-wrap !h-[38px] !px-2.5 w-24">
                <span class="input-affix-unit mr-1">¥</span>
                <input v-model.number="item.unitPrice" type="number" inputmode="decimal" placeholder="0" class="tabular-nums" />
              </div>
              <div class="input-affix-wrap !h-[38px] !px-2 w-16">
                <span class="input-affix-unit mr-0.5">×</span>
                <input v-model.number="item.quantity" type="number" min="1" class="tabular-nums text-center" />
              </div>
              <button
                type="button"
                class="w-8 h-8 rounded-full bg-status-danger-bg text-status-danger-text flex items-center justify-center shrink-0"
                @click="form.extraItems.splice(idx, 1)"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">优惠减免</label>
              <div class="input-affix-wrap">
                <span class="input-affix-unit mr-1.5">¥</span>
                <input v-model.number="form.discount" type="number" inputmode="decimal" placeholder="0" class="tabular-nums" />
              </div>
            </div>
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">单程车程</label>
              <div class="input-affix-wrap">
                <input v-model.number="form.commuteMinutes" type="number" placeholder="0" class="tabular-nums" />
                <span class="input-affix-unit ml-1.5">分钟</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2.5">
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">助理姓名</label>
              <input v-model.trim="form.assistantName" type="text" placeholder="选填" class="w-full input-silk px-3 h-[42px]" />
            </div>
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">助理费</label>
              <div class="input-affix-wrap !px-2.5">
                <span class="input-affix-unit mr-1">¥</span>
                <input v-model.number="form.assistantFee" type="number" inputmode="decimal" placeholder="0" class="tabular-nums" />
              </div>
            </div>
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">渠道返点</label>
              <div class="input-affix-wrap !px-2.5">
                <span class="input-affix-unit mr-1">¥</span>
                <input v-model.number="form.channelCommission" type="number" inputmode="decimal" placeholder="0" class="tabular-nums" />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">肤质记录</label>
              <input v-model.trim="form.skinType" type="text" placeholder="混干皮/T区油" class="w-full input-silk px-3.5 h-[42px]" />
            </div>
            <div class="min-w-0">
              <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">敏感/禁忌</label>
              <input v-model.trim="form.allergyNote" type="text" placeholder="酒精敏感等" class="w-full input-silk px-3.5 h-[42px]" />
            </div>
          </div>

          <div>
            <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">妆造灵感与礼服备注</label>
            <textarea
              v-model.trim="form.notes"
              rows="3"
              placeholder="记录主纱款式、敬酒服颜色、头饰搭配灵感..."
              class="w-full input-silk p-3.5"
            />
          </div>

          <div>
            <label class="block text-[12px] text-ink-secondary mb-2 font-medium">
              试妆 / 礼服参考图（{{ form.referenceImages.length }}/9，自动轻压缩）
            </label>
            <div class="grid grid-cols-3 gap-2.5">
              <div
                v-for="(img, idx) in form.referenceImages"
                :key="img"
                class="relative aspect-square rounded-2xl overflow-hidden bg-brand-soft"
              >
                <img :src="img" alt="参考图" class="w-full h-full object-cover" />
                <button
                  type="button"
                  class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center"
                  @click="form.referenceImages.splice(idx, 1)"
                >
                  <X class="w-3.5 h-3.5" />
                </button>
              </div>

              <label
                v-if="form.referenceImages.length < 9"
                class="aspect-square rounded-2xl bg-[#FCFAFB] border border-dashed border-[#E5CED6] flex flex-col items-center justify-center text-brand cursor-pointer pressable"
              >
                <ImagePlus class="w-6 h-6 mb-1" />
                <span class="text-[11px] font-medium">{{ uploading ? '压缩上传中...' : '上传美图' }}</span>
                <input type="file" accept="image/*" class="hidden" :disabled="uploading" @change="onFileSelect" />
              </label>
            </div>
          </div>
            </div>
          </div>
        </div>
      </section>
        </div>
      </div>
    </div>

    <!-- Docked Bottom Save Bar -->
    <div class="dock-glass-bar px-4 pt-2.5">
      <button
        v-if="activeTab === 'reminder'"
        type="button"
        :disabled="savingReminder"
        class="btn-unified w-full btn-rose text-white disabled:opacity-60"
        @click="submitReminder"
      >
        {{ savingReminder ? '正在保存...' : editingReminderId ? '保存提醒修改' : '保存提醒事项' }}
      </button>
      <button
        v-else
        type="button"
        :disabled="saving"
        class="btn-unified w-full btn-rose text-white disabled:opacity-60"
        @click="submitOrder(false)"
      >
        {{ saving ? '正在保存...' : isEdit ? '保存行程修改' : '确认锁定档期' }}
      </button>
    </div>

    <!-- Clean Bottom Picker Sheet for Saved Main Packages (Pure-white borderless cards) -->
    <van-popup
      v-model:show="showPackagePicker"
      position="bottom"
      teleport="body"
      round
      :style="{ maxHeight: 'calc(var(--app-height, 100vh) * 0.72)', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col" style="max-height: calc(var(--app-height, 100vh) * 0.72)">
        <div class="sheet-grabber shrink-0" />
        <div class="flex items-center justify-between mb-3 shrink-0">
          <div>
            <h3 class="text-[17px] font-semibold text-ink">从报价套餐库选择</h3>
            <p class="text-[11px] text-ink-muted mt-0.5">点选后自动带入妆型名称、基础价与参考时长</p>
          </div>
          <button type="button" class="icon-btn-white" @click="showPackagePicker = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <div class="flex-1 overflow-y-auto no-scrollbar space-y-2.5">
          <button
            v-for="pkg in packages"
            :key="pkg.id"
            type="button"
            class="w-full text-left bg-white rounded-2xl p-3.5 flex items-center justify-between gap-3 pressable"
            @click="applyPackageFromLibrary(pkg)"
          >
            <div class="min-w-0 flex-1">
              <div class="text-[14.5px] font-semibold text-ink truncate">{{ pkg.name }}</div>
              <p v-if="pkg.description" class="text-[11.5px] text-ink-muted mt-0.5 line-clamp-2">{{ pkg.description }}</p>
              <div v-if="pkg.addons && pkg.addons.length > 0" class="text-[11px] text-[#A46B7D] mt-1">
                含 {{ pkg.addons.length }} 项增项（{{ pkg.addons.map((a) => a.name).join('、') }}）
              </div>
            </div>
            <div class="text-right shrink-0 tabular-nums">
              <div class="text-[15px] font-semibold text-brand-deep">
                ¥{{ pkg.price + (pkg.addons || []).reduce((s, a) => s + (Number(a.price) || 0), 0) }}
              </div>
              <div v-if="pkg.defaultDurationMin > 0" class="text-[10.5px] text-ink-muted mt-0.5">
                约 {{ Number.isInteger(pkg.defaultDurationMin / 60) ? pkg.defaultDurationMin / 60 : (pkg.defaultDurationMin / 60).toFixed(1) }}h
              </div>
            </div>
          </button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { watchDebounced } from '@vueuse/core';
import dayjs from 'dayjs';
import Compressor from 'compressorjs';
import { showConfirmDialog, showToast } from 'vant';
import { AlertTriangle, ChevronLeft, ChevronDown, Clock, Moon, X, ImagePlus } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useDataSyncStore } from '@/stores/dataSync';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { triggerMicroCelebration } from '@/utils/celebration';
import { parseWechatBookingText } from '@/utils/wechatParser';
import {
  LUNAR_DAY_NAMES,
  LUNAR_MONTH_NAMES,
  formatLunarMonthDay,
  lunarToSolarDate,
  solarToLunarMonthDay,
} from '@/utils/lunarReminder';
import { IconMagicWand, IconTabCalendar, IconTabItinerary } from '@/components/icons/BeautyIcons';
import type { CalendarReminder, OrderExtraItem, PackageTemplate } from '@/types';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const dataSync = useDataSyncStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

let skipLeaveGuard = false;
const initialFormSnapshot = ref('');
const initialReminderSnapshot = ref('');
const liveConflicts = ref<any[]>([]);
const liveBlockedDates = ref<Array<{ date: string; reason?: string }>>([]);
let conflictReqSeq = 0;

const isEdit = computed(() => Boolean(route.params.id));
const editingReminderId = computed(() => (route.query.reminderId as string) || '');
const activeTab = ref<'order' | 'reminder'>(
  !isEdit.value && (route.query.tab === 'reminder' || Boolean(route.query.reminderId)) ? 'reminder' : 'order'
);
const savingReminder = ref(false);

const initialDateStr = (route.query.date as string) || dayjs().format('YYYY-MM-DD');
const initLunar = solarToLunarMonthDay(initialDateStr);

const reminderTypes: Array<{ value: CalendarReminder['type']; label: string }> = [
  { value: 'TASK', label: '日常事项' },
  { value: 'BIRTHDAY', label: '生日' },
  { value: 'ANNIVERSARY', label: '纪念日' },
];

const repeatOptions: Array<{ value: CalendarReminder['repeatType']; label: string }> = [
  { value: 'NONE', label: '仅一次' },
  { value: 'YEARLY', label: '每年重复' },
  { value: 'MONTHLY', label: '每月重复' },
];

const reminderForm = reactive({
  type: 'TASK' as CalendarReminder['type'],
  title: '',
  calendarType: 'SOLAR' as CalendarReminder['calendarType'],
  solarDate: initialDateStr,
  lunarMonth: initLunar.lunarMonth,
  lunarDay: initLunar.lunarDay,
  repeatType: 'NONE' as CalendarReminder['repeatType'],
  remindTime: '09:00',
  note: '',
});

const reminderTitlePlaceholder = computed(() => {
  if (reminderForm.type === 'BIRTHDAY') return '如：闺蜜小美生日、妈妈生日...';
  if (reminderForm.type === 'ANNIVERSARY') return '如：结婚纪念日、工作室周年...';
  return '如：交工作室房租、买睫毛耗材...';
});

const solarDateLunarPreview = computed(() => {
  const { lunarMonth, lunarDay } = solarToLunarMonthDay(reminderForm.solarDate || dayjs().format('YYYY-MM-DD'));
  return formatLunarMonthDay(lunarMonth, lunarDay);
});

const lunarDateSolarPreview = computed(() => {
  const solar = lunarToSolarDate(dayjs().year(), reminderForm.lunarMonth, reminderForm.lunarDay);
  return dayjs(solar).format('YYYY年M月D日');
});

function selectReminderType(type: CalendarReminder['type']) {
  reminderForm.type = type;
  if (!editingReminderId.value) {
    reminderForm.repeatType = type === 'BIRTHDAY' || type === 'ANNIVERSARY' ? 'YEARLY' : 'NONE';
  }
}

function switchReminderCalendar(cal: CalendarReminder['calendarType']) {
  if (reminderForm.calendarType === cal) return;
  reminderForm.calendarType = cal;
  if (cal === 'LUNAR') {
    const l = solarToLunarMonthDay(reminderForm.solarDate || dayjs().format('YYYY-MM-DD'));
    reminderForm.lunarMonth = l.lunarMonth;
    reminderForm.lunarDay = l.lunarDay;
  } else {
    reminderForm.solarDate = lunarToSolarDate(dayjs().year(), reminderForm.lunarMonth, reminderForm.lunarDay);
  }
}

async function submitReminder() {
  if (!reminderForm.title.trim()) {
    return showToast('请输入事项标题');
  }
  const computedSolarDate =
    reminderForm.calendarType === 'LUNAR'
      ? lunarToSolarDate(dayjs().year(), reminderForm.lunarMonth, reminderForm.lunarDay)
      : reminderForm.solarDate;

  savingReminder.value = true;
  try {
    const payload = {
      type: reminderForm.type,
      title: reminderForm.title.trim(),
      calendarType: reminderForm.calendarType,
      solarDate: computedSolarDate,
      lunarMonth: reminderForm.calendarType === 'LUNAR' ? reminderForm.lunarMonth : null,
      lunarDay: reminderForm.calendarType === 'LUNAR' ? reminderForm.lunarDay : null,
      repeatType: reminderForm.repeatType,
      remindTime: reminderForm.remindTime || null,
      note: reminderForm.note.trim(),
    };
    if (editingReminderId.value) {
      await http.put(`/reminders/${editingReminderId.value}`, payload);
      showToast('提醒已更新');
    } else {
      await http.post('/reminders', payload);
      showToast('提醒已保存');
    }
    dataSync.bump('reminders');
    skipLeaveGuard = true;
    router.replace('/calendar');
  } catch (err: any) {
    showToast(err?.response?.data?.error || '保存提醒失败');
  } finally {
    savingReminder.value = false;
  }
}
const loadingOrder = ref(Boolean(route.params.id));
const showWechatParser = ref(false);
const showPackagePicker = ref(false);
const showAdvanced = ref(false);
const wechatText = ref('');
const saving = ref(false);
const uploading = ref(false);
const packages = ref<PackageTemplate[]>([]);

const clientSourcePresets = ['小红书', '婚庆合作', '朋友转介绍', '抖音', '婚礼纪', '自然到店'];

const form = reactive({
  serviceDate: (route.query.date as string) || dayjs().format('YYYY-MM-DD'),
  endDate: '',
  startTime: '05:30',
  endTime: '13:30',
  clientName: '',
  clientPhone: '',
  clientSource: '',
  serviceType: '新娘全天跟妆',
  location: '',
  basePrice: 3280,
  depositPaid: 0,
  discount: 0,
  commuteMinutes: 45,
  assistantName: '',
  assistantFee: 0,
  channelCommission: 0,
  skinType: '',
  allergyNote: '',
  notes: '',
  extraItems: [] as OrderExtraItem[],
  referenceImages: [] as string[],
});

function formatDisplayDate(d: string) {
  if (!d) return '';
  return dayjs(d).format('YYYY.MM.DD');
}

const mainPackages = computed(() => packages.value.filter((p) => p.category === 'MAIN'));
const extraPackages = computed(() => packages.value.filter((p) => p.category === 'EXTRA'));

function applyPackageFromLibrary(pkg: PackageTemplate) {
  form.serviceType = pkg.name;
  form.basePrice = pkg.price;
  if (pkg.defaultDurationMin > 0 && form.startTime) {
    const [h, m] = form.startTime.split(':').map(Number);
    const totalMin = Math.min(23 * 60 + 59, (h || 0) * 60 + (m || 0) + pkg.defaultDurationMin);
    form.endTime = `${String(Math.floor(totalMin / 60)).padStart(2, '0')}:${String(totalMin % 60).padStart(2, '0')}`;
  }
  if (pkg.addons && pkg.addons.length > 0) {
    form.extraItems = pkg.addons.map((a) => ({
      name: a.name,
      unitPrice: Number(a.price) || 0,
      quantity: 1,
      subtotal: Number(a.price) || 0,
    }));
  }
  showPackagePicker.value = false;
  showToast(`已带入「${pkg.name}」`);
}

const extraTotal = computed(() =>
  form.extraItems.reduce((sum, i) => sum + (Number(i.unitPrice) || 0) * (Number(i.quantity) || 1), 0)
);
const computedTotal = computed(() =>
  Math.max(0, (Number(form.basePrice) || 0) + extraTotal.value - (Number(form.discount) || 0))
);
const computedBalance = computed(() => Math.max(0, computedTotal.value - (Number(form.depositPaid) || 0)));

onMounted(async () => {
  // Pre-fill bride info when launched from Client CRM Archive ("新建复购/正日行程")
  if (!isEdit.value) {
    if (typeof route.query.clientName === 'string' && route.query.clientName) {
      form.clientName = route.query.clientName;
    }
    if (typeof route.query.clientPhone === 'string' && route.query.clientPhone) {
      form.clientPhone = route.query.clientPhone;
    }
    if (typeof route.query.skinType === 'string' && route.query.skinType) {
      form.skinType = route.query.skinType;
    }
    if (typeof route.query.allergyNote === 'string' && route.query.allergyNote) {
      form.allergyNote = route.query.allergyNote;
    }
  }

  try {
    const { data } = await http.get('/packages');
    packages.value = data.packages || [];
    const presetPkgId = route.query.packageId as string | undefined;
    if (!isEdit.value && presetPkgId) {
      const target = packages.value.find((p) => p.id === presetPkgId);
      if (target) applyPackageFromLibrary(target);
    }
  } catch {
    // ignore
  }

  if (editingReminderId.value) {
    try {
      const { data } = await http.get(`/reminders/${editingReminderId.value}`);
      const r = data.reminder as CalendarReminder;
      reminderForm.type = r.type;
      reminderForm.title = r.title;
      reminderForm.calendarType = r.calendarType;
      reminderForm.solarDate = r.solarDate;
      if (r.lunarMonth && r.lunarDay) {
        reminderForm.lunarMonth = r.lunarMonth;
        reminderForm.lunarDay = r.lunarDay;
      } else {
        const l = solarToLunarMonthDay(r.solarDate);
        reminderForm.lunarMonth = l.lunarMonth;
        reminderForm.lunarDay = l.lunarDay;
      }
      reminderForm.repeatType = r.repeatType;
      reminderForm.remindTime = r.remindTime || '09:00';
      reminderForm.note = r.note || '';
    } catch {
      showToast('加载提醒失败');
    }
  }

  if (isEdit.value) {
    try {
      const { data } = await http.get(`/orders/${route.params.id}`);
      const o = data.order;
      form.serviceDate = o.serviceDate;
      form.endDate = o.endDate || '';
      form.startTime = o.startTime;
      form.endTime = o.endTime;
      form.clientName = o.clientName;
      form.clientPhone = o.clientPhone || '';
      form.clientSource = o.clientSource || o.client?.source || '';
      form.serviceType = o.serviceType;
      form.location = o.location || '';
      form.basePrice = o.basePrice;
      form.depositPaid = o.depositPaid;
      form.discount = o.discount;
      form.commuteMinutes = o.commuteMinutes;
      form.assistantName = o.assistantName || '';
      form.assistantFee = o.assistantFee;
      form.channelCommission = o.channelCommission;
      form.skinType = o.skinType || '';
      form.allergyNote = o.allergyNote || '';
      form.notes = o.notes || '';
      form.extraItems = o.extraItems || [];
      form.referenceImages = o.referenceImages || [];
      if (form.extraItems.length || form.notes || form.referenceImages.length) {
        showAdvanced.value = true;
      }
    } catch {
      showToast('加载订单失败');
    } finally {
      loadingOrder.value = false;
    }
  }

  initialFormSnapshot.value = JSON.stringify(form);
  initialReminderSnapshot.value = JSON.stringify(reminderForm);
  void checkLiveConflicts();
});

async function checkLiveConflicts() {
  if (activeTab.value !== 'order' || !form.serviceDate) return;
  const seq = ++conflictReqSeq;
  try {
    const { data } = await http.get('/orders/conflicts', {
      params: {
        serviceDate: form.serviceDate,
        endDate: form.endDate || undefined,
        startTime: form.startTime,
        endTime: form.endTime,
        excludeId: isEdit.value ? String(route.params.id) : undefined,
      },
    });
    if (seq !== conflictReqSeq) return;
    liveConflicts.value = data?.conflicts || [];
    liveBlockedDates.value = data?.blockedDates || [];
  } catch {
    if (seq === conflictReqSeq) {
      liveConflicts.value = [];
      liveBlockedDates.value = [];
    }
  }
}

watchDebounced(
  [() => form.serviceDate, () => form.endDate, () => form.startTime, () => form.endTime, () => activeTab.value],
  () => {
    void checkLiveConflicts();
  },
  { debounce: 260 }
);

onBeforeRouteLeave(async () => {
  if (skipLeaveGuard) return true;
  const isDirty =
    activeTab.value === 'reminder'
      ? Boolean(initialReminderSnapshot.value && JSON.stringify(reminderForm) !== initialReminderSnapshot.value)
      : Boolean(initialFormSnapshot.value && JSON.stringify(form) !== initialFormSnapshot.value);
  if (!isDirty) return true;
  try {
    await showConfirmDialog({
      title: '放弃未保存的编辑？',
      message: '当前表单已有修改尚未保存，离开后将不会保留',
      confirmButtonText: '确认离开',
      cancelButtonText: '继续编辑',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    return true;
  } catch {
    return false;
  }
});

function addExtraItem(name = '', unitPrice = 0) {
  form.extraItems.push({ name, unitPrice, quantity: 1, subtotal: unitPrice });
}

function fillSampleWechat() {
  wechatText.value = '12月06日早上5点半 杭州君悦酒店1906 新娘沈清梨 13988776655 全天跟妆';
}

function applyWechatParse() {
  if (!wechatText.value.trim()) {
    showToast('请先粘贴聊天记录');
    return;
  }
  const parsed = parseWechatBookingText(wechatText.value);
  if (parsed.serviceDate) form.serviceDate = parsed.serviceDate;
  if (parsed.startTime) form.startTime = parsed.startTime;
  if (parsed.clientName) form.clientName = parsed.clientName;
  if (parsed.clientPhone) form.clientPhone = parsed.clientPhone;
  if (parsed.location) form.location = parsed.location;
  if (parsed.serviceType) form.serviceType = parsed.serviceType;
  showWechatParser.value = false;
  showToast('已自动识别并填入');
}

function onFileSelect(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploading.value = true;

  new Compressor(file, {
    quality: 0.72,
    maxWidth: 1280,
    maxHeight: 1280,
    async success(result) {
      try {
        const fd = new FormData();
        fd.append('file', result, file.name);
        const { data } = await http.post('/upload', fd);
        form.referenceImages.push(data.url);
      } catch {
        showToast('图片上传失败');
      } finally {
        uploading.value = false;
        input.value = '';
      }
    },
    error() {
      uploading.value = false;
      input.value = '';
      showToast('图片压缩失败');
    },
  });
}

async function submitOrder(force = false) {
  if (!form.clientName || !form.serviceDate) {
    showToast('请填写新娘姓名和服务日期');
    return;
  }
  if (form.endDate && form.endDate < form.serviceDate) {
    showToast('跨天结束日不能早于服务日期');
    return;
  }
  if ((!form.endDate || form.endDate === form.serviceDate) && form.endTime && form.startTime && form.endTime <= form.startTime) {
    showToast('单日行程的结束时间需晚于开始时间');
    return;
  }
  if (form.basePrice < 0 || form.depositPaid < 0 || form.discount < 0) {
    showToast('金额不能为负数');
    return;
  }
  const subtotal = (Number(form.basePrice) || 0) + extraTotal.value;
  if ((Number(form.discount) || 0) > subtotal) {
    showToast('优惠减免不能大于原价合计');
    return;
  }
  if ((Number(form.depositPaid) || 0) > computedTotal.value) {
    showToast('已收定金不能大于订单总额');
    return;
  }
  saving.value = true;
  try {
    const cleanExtras = form.extraItems.map((it) => {
      const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      const quantity = Math.max(1, Math.trunc(Number(it.quantity) || 1));
      return { ...it, unitPrice, quantity, subtotal: Number((unitPrice * quantity).toFixed(2)) };
    });
    const payload = {
      ...form,
      extraItems: cleanExtras,
      endDate: form.endDate || null,
      force,
    };
    if (isEdit.value) {
      await http.put(`/orders/${route.params.id}`, payload);
      dataSync.bump('orders', 'finance', 'clients');
      skipLeaveGuard = true;
      showToast('修改已保存');
      router.replace(`/orders/${route.params.id}`);
    } else {
      const { data } = await http.post('/orders', payload);
      dataSync.bump('orders', 'finance', 'clients');
      skipLeaveGuard = true;
      triggerMicroCelebration({ theme: ui.activeTheme, count: 32 });
      showToast('档期已锁定 ✨');
      router.replace(`/orders/${data.order.id}`);
    }
  } catch (err: any) {
    if (err?.response?.status === 409 && err?.response?.data?.code === 'SCHEDULE_CONFLICT') {
      const conflicts = err.response.data.conflicts || [];
      const summary = conflicts
        .map((c: any) => `${c.startTime}-${c.endTime} ${c.clientName}（${c.reason}）`)
        .join('\n');
      try {
        await showConfirmDialog({
          title: '温柔提醒：档期时间紧凑',
          message: `${summary}\n\n确认仍要排入这单吗？`,
          confirmButtonText: '仍要排单',
          confirmButtonColor: ui.themeConfig.switchActiveColor,
        });
        saving.value = false;
        await submitOrder(true);
        return;
      } catch {
        // user cancelled
      }
    } else {
      showToast(err?.response?.data?.error || '保存失败');
    }
  } finally {
    saving.value = false;
  }
}
</script>
