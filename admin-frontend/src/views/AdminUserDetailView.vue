<template>
  <div class="space-y-5">
    <!-- Top Header & Actions -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="flex items-start gap-3 min-w-0">
        <router-link to="/users" class="shadcn-icon-btn" title="返回账号列表">
          <ArrowLeft class="w-4 h-4 shrink-0" />
        </router-link>
        <div class="min-w-0">
          <div v-if="loading && !data" class="space-y-1.5 py-0.5">
            <div class="shadcn-skeleton h-6 w-44" />
            <div class="shadcn-skeleton h-3.5 w-64" />
          </div>
          <template v-else>
            <div class="flex items-center gap-2 flex-wrap">
              <h1 class="text-xl font-semibold tracking-tight text-zinc-950 truncate">
                {{ data?.user?.studioName || '账号详情' }}
              </h1>
              <span v-if="data?.user" class="text-sm font-mono text-zinc-500">@{{ data.user.username }}</span>
              <span
                v-if="data?.user && !data.user.disabled"
                class="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                正常
              </span>
              <span
                v-else-if="data?.user?.disabled"
                class="px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200"
              >
                已禁用
              </span>
            </div>
            <p class="text-xs text-zinc-500 mt-0.5">
              单账号全量数据管理页 · 支持对该账号下所有业务数据进行增、删、改、查
            </p>
          </template>
        </div>
      </div>

      <div v-if="data?.user" class="flex items-center gap-2 flex-wrap">
        <button class="shadcn-btn-outline h-9 px-3 text-xs" :disabled="loading" @click="loadData">
          <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
        <button
          class="shadcn-btn-outline h-9 px-3 text-xs"
          :class="data.user.disabled ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50' : 'text-amber-700 border-amber-200 hover:bg-amber-50'"
          @click="toggleAccountStatus"
        >
          <CheckCircle2 v-if="data.user.disabled" class="w-4 h-4 shrink-0" />
          <Ban v-else class="w-4 h-4 shrink-0" />
          <span>{{ data.user.disabled ? '启用账号' : '禁用账号' }}</span>
        </button>
        <button class="shadcn-btn-outline h-9 px-3 text-xs" @click="openResetPwdModal">
          <Lock class="w-4 h-4 shrink-0" />
          <span>重置密码</span>
        </button>
        <button class="shadcn-btn-outline h-9 px-3 text-xs" @click="downloadUserBackup">
          <Download class="w-4 h-4 shrink-0" />
          <span>导出 JSON</span>
        </button>
        <button class="shadcn-btn-outline h-9 px-3 text-xs" @click="resetTokens">
          <KeyRound class="w-4 h-4 shrink-0" />
          <span>重置密钥</span>
        </button>
        <button
          v-if="data.sessions?.length"
          class="shadcn-btn-outline h-9 px-3 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
          @click="kickAllSessions"
        >
          <LogOut class="w-4 h-4 shrink-0" />
          <span>踢出全部设备 ({{ data.sessions.length }})</span>
        </button>
      </div>
    </div>

    <!-- Load Error Recovery Banner -->
    <div
      v-if="loadError && !loading"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center justify-between gap-3"
    >
      <span>{{ loadError }}</span>
      <button type="button" class="shadcn-btn-outline h-7 px-2.5 text-xs shrink-0" @click="loadData">
        重新加载
      </button>
    </div>

    <!-- KPI Strip -->
    <div v-if="data" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
      <div class="shadcn-card p-3.5">
        <div class="text-[11px] text-zinc-500">有效订单</div>
        <div class="text-lg font-bold mt-0.5 tabular-nums">{{ data.summary.ordersCount }}</div>
      </div>
      <div class="shadcn-card p-3.5">
        <div class="text-[11px] text-zinc-500">总营收</div>
        <div class="text-lg font-bold mt-0.5 tabular-nums">¥{{ fmtMoney(data.summary.revenue) }}</div>
      </div>
      <div class="shadcn-card p-3.5">
        <div class="text-[11px] text-zinc-500">已实收</div>
        <div class="text-lg font-bold mt-0.5 tabular-nums text-emerald-700">¥{{ fmtMoney(data.summary.received) }}</div>
      </div>
      <div class="shadcn-card p-3.5">
        <div class="text-[11px] text-zinc-500">待收尾款</div>
        <div class="text-lg font-bold mt-0.5 tabular-nums text-amber-700">¥{{ fmtMoney(data.summary.balanceDue) }}</div>
      </div>
      <div class="shadcn-card p-3.5">
        <div class="text-[11px] text-zinc-500">累计开支</div>
        <div class="text-lg font-bold mt-0.5 tabular-nums text-red-600">¥{{ fmtMoney(data.summary.expenses) }}</div>
      </div>
      <div class="shadcn-card p-3.5">
        <div class="text-[11px] text-zinc-500">净收益</div>
        <div class="text-lg font-bold mt-0.5 tabular-nums">¥{{ fmtMoney(data.summary.netProfit) }}</div>
      </div>
    </div>

    <!-- Tabs Bar with Silky Sliding Underline + URL ?tab= Sync -->
    <div v-if="data" ref="tabStripRef" class="shadcn-card px-3 pt-1 relative flex items-center gap-1 overflow-x-auto admin-fade-in">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :data-tab-key="tab.key"
        class="px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors relative"
        :class="
          activeTab === tab.key
            ? 'text-zinc-950 font-semibold'
            : 'text-zinc-500 hover:text-zinc-900'
        "
        @click="selectTab(tab.key)"
      >
        {{ tab.label }}
        <span v-if="tab.count !== undefined" class="ml-1 text-[11px] text-zinc-400">({{ tab.count }})</span>
      </button>
      <span
        aria-hidden="true"
        class="admin-tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full transition-all duration-200 ease-out"
        :style="{
          transform: `translate3d(${tabIndicator.left}px, 0, 0)`,
          width: `${tabIndicator.width}px`,
          opacity: tabIndicator.width > 0 ? 1 : 0,
        }"
      />
    </div>

    <!-- Skeleton Screen while initial loading -->
    <template v-if="loading && !data">
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div v-for="i in 6" :key="i" class="shadcn-card p-3.5 space-y-2">
          <div class="shadcn-skeleton h-3 w-14" />
          <div class="shadcn-skeleton h-6 w-20" />
        </div>
      </div>
      <div class="shadcn-card p-4 space-y-3">
        <div class="flex gap-3 border-b border-zinc-100 pb-3">
          <div v-for="i in 6" :key="i" class="shadcn-skeleton h-5 w-16" />
        </div>
        <div v-for="i in 5" :key="i" class="flex items-center justify-between py-2.5 border-b border-zinc-100">
          <div class="shadcn-skeleton h-4 w-36" />
          <div class="shadcn-skeleton h-4 w-24" />
          <div class="shadcn-skeleton h-4 w-20" />
          <div class="shadcn-skeleton h-7 w-24 rounded-md" />
        </div>
      </div>
    </template>

    <template v-else-if="data">
      <!-- ==================== TAB 1: ORDERS ==================== -->
      <div v-if="activeTab === 'orders'" class="space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="relative sm:w-72">
            <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="orderSearch"
              type="text"
              placeholder="搜索客户姓名、标题、地点..."
              class="shadcn-input shadcn-input-search w-full"
            />
          </div>
          <button class="shadcn-btn-primary" @click="openOrderModal()">
            <Plus class="w-4 h-4 shrink-0" />
            <span>新建订单</span>
          </button>
        </div>

        <div class="shadcn-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] uppercase text-zinc-500">
                  <th class="py-3 px-4">档期日期</th>
                  <th class="py-3 px-4">客户 / 标题</th>
                  <th class="py-3 px-4">状态</th>
                  <th class="py-3 px-4 text-right">总价</th>
                  <th class="py-3 px-4 text-right">已付</th>
                  <th class="py-3 px-4 text-right">尾款</th>
                  <th class="py-3 px-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                <tr
                  v-for="o in filteredOrders"
                  :key="o.id"
                  class="hover:bg-zinc-50/70"
                  :class="{ 'opacity-60 bg-zinc-50': o.deletedAt }"
                >
                  <td class="py-3 px-4 tabular-nums whitespace-nowrap">
                    <div>{{ o.serviceDate }}</div>
                    <div class="text-xs text-zinc-400">{{ o.startTime }}-{{ o.endTime }}</div>
                  </td>
                  <td class="py-3 px-4">
                    <div class="font-medium text-zinc-950">
                      {{ o.clientName }} · {{ o.title }}
                      <span v-if="o.deletedAt" class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-600">回收站</span>
                    </div>
                    <div class="text-xs text-zinc-500">{{ o.location || '未填地点' }} <span v-if="o.clientPhone">· {{ o.clientPhone }}</span></div>
                  </td>
                  <td class="py-3 px-4 text-xs">{{ statusLabel(o.status) }}</td>
                  <td class="py-3 px-4 text-right tabular-nums">¥{{ fmtMoney(o.totalAmount) }}</td>
                  <td class="py-3 px-4 text-right tabular-nums text-emerald-700 font-medium">¥{{ fmtMoney(o.depositPaid) }}</td>
                  <td class="py-3 px-4 text-right tabular-nums text-amber-700">¥{{ fmtMoney(o.balanceDue) }}</td>
                  <td class="py-3 px-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button
                        v-if="!o.deletedAt && o.status !== 'CANCELLED' && Number(o.balanceDue || 0) > 0"
                        class="shadcn-btn-outline h-7 px-2 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                        @click="openQuickPaymentForOrder(o)"
                      >
                        +记收款
                      </button>
                      <button class="shadcn-btn-outline h-7 px-2 text-xs" @click="openOrderModal(o)">编辑</button>
                      <button
                        v-if="o.deletedAt"
                        class="shadcn-btn-outline h-7 px-2 text-xs text-emerald-700"
                        @click="restoreOrder(o)"
                      >
                        恢复
                      </button>
                      <button
                        class="shadcn-btn-outline h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                        @click="deleteOrder(o, Boolean(o.deletedAt))"
                      >
                        {{ o.deletedAt ? '彻底删除' : '删除' }}
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="filteredOrders.length === 0">
                  <td colspan="7" class="py-10 text-center text-zinc-400">暂无订单数据</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 2: PAYMENTS ==================== -->
      <div v-else-if="activeTab === 'payments'" class="space-y-3">
        <div class="flex justify-end">
          <button class="shadcn-btn-primary" :disabled="activeOrders.length === 0" @click="openPaymentModal()">
            <Plus class="w-4 h-4 shrink-0" />
            <span>新增收款流水</span>
          </button>
        </div>
        <div class="shadcn-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] uppercase text-zinc-500">
                  <th class="py-3 px-4">收款时间</th>
                  <th class="py-3 px-4">关联订单</th>
                  <th class="py-3 px-4">类型 / 渠道</th>
                  <th class="py-3 px-4 text-right">金额</th>
                  <th class="py-3 px-4">备注</th>
                  <th class="py-3 px-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                <tr v-for="p in data.payments" :key="p.id" class="hover:bg-zinc-50/70">
                  <td class="py-3 px-4 text-xs tabular-nums">{{ fmtDateTime(p.paidAt) }}</td>
                  <td class="py-3 px-4">{{ p.order?.clientName }} · {{ p.order?.title }}</td>
                  <td class="py-3 px-4 text-xs">{{ paymentTypeLabel(p.type) }} / {{ paymentChannelLabel(p.channel) }}</td>
                  <td class="py-3 px-4 text-right tabular-nums font-medium text-emerald-700">+¥{{ fmtMoney(p.amount) }}</td>
                  <td class="py-3 px-4 text-xs text-zinc-500">{{ p.note || '-' }}</td>
                  <td class="py-3 px-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button class="shadcn-btn-outline h-7 px-2 text-xs" @click="openPaymentModal(p)">编辑</button>
                      <button class="shadcn-btn-outline h-7 px-2 text-xs text-red-600 hover:bg-red-50" @click="deletePayment(p)">删除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="data.payments.length === 0">
                  <td colspan="6" class="py-10 text-center text-zinc-400">暂无收款流水</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 3: EXPENSES ==================== -->
      <div v-else-if="activeTab === 'expenses'" class="space-y-3">
        <div class="flex justify-end">
          <button class="shadcn-btn-primary" @click="openExpenseModal()">
            <Plus class="w-4 h-4 shrink-0" />
            <span>新增开支</span>
          </button>
        </div>
        <div class="shadcn-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] uppercase text-zinc-500">
                  <th class="py-3 px-4">时间</th>
                  <th class="py-3 px-4">分类</th>
                  <th class="py-3 px-4 text-right">金额</th>
                  <th class="py-3 px-4">备注</th>
                  <th class="py-3 px-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                <tr v-for="e in data.expenses" :key="e.id" class="hover:bg-zinc-50/70">
                  <td class="py-3 px-4 text-xs tabular-nums">{{ fmtDateTime(e.incurredAt) }}</td>
                  <td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 text-xs">{{ e.category }}</span></td>
                  <td class="py-3 px-4 text-right tabular-nums font-medium text-red-600">-¥{{ fmtMoney(e.amount) }}</td>
                  <td class="py-3 px-4 text-xs text-zinc-600">{{ e.note || '-' }}</td>
                  <td class="py-3 px-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button class="shadcn-btn-outline h-7 px-2 text-xs" @click="openExpenseModal(e)">编辑</button>
                      <button class="shadcn-btn-outline h-7 px-2 text-xs text-red-600 hover:bg-red-50" @click="deleteExpense(e)">删除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="data.expenses.length === 0">
                  <td colspan="5" class="py-10 text-center text-zinc-400">暂无开支记录</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 4: CLIENTS ==================== -->
      <div v-else-if="activeTab === 'clients'" class="space-y-3">
        <div class="flex justify-end">
          <button class="shadcn-btn-primary" @click="openClientModal()">
            <Plus class="w-4 h-4 shrink-0" />
            <span>新增客户</span>
          </button>
        </div>
        <div class="shadcn-card overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] uppercase text-zinc-500">
                  <th class="py-3 px-4">姓名</th>
                  <th class="py-3 px-4">电话 / 微信</th>
                  <th class="py-3 px-4">来源 / 肤质</th>
                  <th class="py-3 px-4 text-right">订单数</th>
                  <th class="py-3 px-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                <tr v-for="c in data.clients" :key="c.id" class="hover:bg-zinc-50/70">
                  <td class="py-3 px-4 font-medium text-zinc-950">{{ c.name }}</td>
                  <td class="py-3 px-4 text-xs text-zinc-600">{{ c.phone || '-' }} / {{ c.wechat || '-' }}</td>
                  <td class="py-3 px-4 text-xs text-zinc-500">{{ c.source || '-' }} · {{ c.skinType || '-' }}</td>
                  <td class="py-3 px-4 text-right tabular-nums">{{ c._count?.orders || 0 }}</td>
                  <td class="py-3 px-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button class="shadcn-btn-outline h-7 px-2 text-xs" @click="openClientModal(c)">编辑</button>
                      <button class="shadcn-btn-outline h-7 px-2 text-xs text-red-600 hover:bg-red-50" @click="deleteClient(c)">删除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="data.clients.length === 0">
                  <td colspan="5" class="py-10 text-center text-zinc-400">暂无客户档案</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 5: PACKAGES ==================== -->
      <div v-else-if="activeTab === 'packages'" class="space-y-3">
        <div class="flex justify-end">
          <button class="shadcn-btn-primary" @click="openPackageModal()">
            <Plus class="w-4 h-4 shrink-0" />
            <span>新增套餐</span>
          </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div v-for="pkg in data.packages" :key="pkg.id" class="shadcn-card p-4 flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-zinc-950">{{ pkg.name }}</span>
                <span class="font-bold tabular-nums text-zinc-900">¥{{ fmtMoney(pkg.price) }}</span>
              </div>
              <div class="text-xs text-zinc-400 mt-0.5">
                {{ pkg.category === 'MAIN' ? '主套餐' : '加项' }} · 时长 {{ pkg.defaultDurationMin }} 分钟
              </div>
              <p class="text-xs text-zinc-600 mt-2">{{ pkg.description || '无描述' }}</p>
            </div>
            <div class="pt-2 border-t border-zinc-100 flex justify-end gap-1.5">
              <button class="shadcn-btn-outline h-7 px-2.5 text-xs" @click="openPackageModal(pkg)">编辑</button>
              <button class="shadcn-btn-outline h-7 px-2.5 text-xs text-red-600 hover:bg-red-50" @click="deletePackage(pkg)">删除</button>
            </div>
          </div>
          <div v-if="data.packages.length === 0" class="col-span-full shadcn-card py-10 text-center text-zinc-400">暂无套餐模板</div>
        </div>
      </div>

      <!-- ==================== TAB 6: REMINDERS ==================== -->
      <div v-else-if="activeTab === 'reminders'" class="space-y-3">
        <div class="flex justify-end">
          <button class="shadcn-btn-primary" @click="openReminderModal()">
            <Plus class="w-4 h-4 shrink-0" />
            <span>新增提醒</span>
          </button>
        </div>
        <div class="shadcn-card overflow-hidden">
          <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] uppercase text-zinc-500">
                <th class="py-3 px-4">标题</th>
                <th class="py-3 px-4">日期 / 历法</th>
                <th class="py-3 px-4">重复</th>
                <th class="py-3 px-4">备注</th>
                <th class="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100">
              <tr v-for="r in data.reminders" :key="r.id" class="hover:bg-zinc-50/70" :class="{ 'opacity-60 bg-zinc-50': r.deletedAt }">
                <td class="py-3 px-4 font-medium text-zinc-950">
                  {{ r.title }}
                  <span v-if="r.deletedAt" class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-600">回收站</span>
                </td>
                <td class="py-3 px-4 text-xs tabular-nums whitespace-nowrap">{{ r.solarDate }} ({{ calendarTypeLabel(r.calendarType) }})</td>
                <td class="py-3 px-4 text-xs text-zinc-500 whitespace-nowrap">{{ repeatTypeLabel(r.repeatType) }}</td>
                <td class="py-3 px-4 text-xs text-zinc-500">{{ r.note || '-' }}</td>
                <td class="py-3 px-4 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1.5">
                    <button class="shadcn-btn-outline h-7 px-2 text-xs" @click="openReminderModal(r)">编辑</button>
                    <button class="shadcn-btn-outline h-7 px-2 text-xs text-red-600 hover:bg-red-50" @click="deleteReminder(r)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="data.reminders.length === 0">
                <td colspan="5" class="py-10 text-center text-zinc-400">暂无日程提醒</td>
              </tr>
            </tbody>
          </table>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 7: SESSIONS ==================== -->
      <div v-else-if="activeTab === 'sessions'" class="shadcn-card overflow-hidden">
        <div class="px-4 py-3 border-b border-zinc-200 bg-zinc-50/50 text-xs text-zinc-500">
          已启用持久化 Device ID 识别：同一台设备切换 Wi-Fi / 5G 仍合并为 1 台设备；同一 Wi-Fi 下不同手机可独立识别。
        </div>
        <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] uppercase text-zinc-500">
              <th class="py-3 px-4">设备信息 / 设备 ID</th>
              <th class="py-3 px-4">IP / 归属地</th>
              <th class="py-3 px-4">最近活跃</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100">
            <tr v-for="s in data.sessions" :key="s.id" class="hover:bg-zinc-50/70">
              <td class="py-3 px-4">
                <div class="font-medium text-zinc-900">{{ s.deviceLabel || s.deviceInfo }}</div>
                <div v-if="s.deviceLabel" class="text-[11px] text-zinc-500">{{ s.deviceInfo }}</div>
                <div v-if="s.deviceId" class="text-[11px] font-mono text-zinc-400 mt-0.5">ID: {{ s.deviceId.slice(0, 10) }}</div>
              </td>
              <td class="py-3 px-4">
                <div class="font-mono text-xs text-zinc-700">{{ s.ip }}</div>
                <div v-if="s.ipLocation" class="text-[11px] text-zinc-500 mt-0.5">{{ s.ipLocation }}</div>
              </td>
              <td class="py-3 px-4 text-xs tabular-nums text-zinc-500 whitespace-nowrap">{{ fmtDateTime(s.lastActiveAt) }}</td>
              <td class="py-3 px-4 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                  <button class="shadcn-btn-outline h-7 px-2.5 text-xs" @click="openSessionLabelModal(s)">
                    备注
                  </button>
                  <button class="shadcn-btn-outline h-7 px-2.5 text-xs text-red-600 hover:bg-red-50" @click="kickSession(s.id)">
                    踢下线
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="data.sessions.length === 0">
              <td colspan="4" class="py-10 text-center text-zinc-400">该账号当前无在线设备</td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>

      <!-- ==================== TAB 8: UPLOADS (In-App Lightbox + Safe URLs) ==================== -->
      <div v-else-if="activeTab === 'uploads'" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        <div v-for="(f, idx) in data.uploads" :key="f.id" class="shadcn-card shadcn-card-interactive overflow-hidden flex flex-col">
          <button
            type="button"
            class="aspect-square bg-zinc-100 block w-full overflow-hidden cursor-zoom-in"
            @click="uploadLightboxIdx = idx"
          >
            <img :src="safeUploadUrl(f.url)" class="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-200" loading="lazy" decoding="async" />
          </button>
          <div class="p-2.5 flex items-center justify-between text-xs">
            <span class="text-zinc-500 tabular-nums">{{ (f.size / 1024).toFixed(1) }} KB</span>
            <button class="text-red-600 hover:underline font-medium" @click="deleteUpload(f.id)">删除</button>
          </div>
        </div>
        <div v-if="data.uploads.length === 0" class="col-span-full shadcn-card py-12 text-center text-zinc-400">暂无上传图片</div>
      </div>

      <!-- ==================== TAB 9: PROFILE ==================== -->
      <div v-else-if="activeTab === 'profile'" class="space-y-4 max-w-2xl">
        <div class="shadcn-card p-6">
          <h2 class="text-sm font-semibold text-zinc-950">编辑账号基础资料</h2>
          <form class="space-y-4 mt-4" @submit.prevent="saveProfile">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">工作室名称</label>
                <input v-model="profileForm.studioName" type="text" required class="shadcn-input w-full" />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">绑定手机号</label>
                <input v-model="profileForm.phone" type="text" class="shadcn-input w-full" placeholder="选填" />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">月度营收目标 (¥)</label>
                <input v-model.number="profileForm.monthlyTarget" type="number" min="0" class="shadcn-input w-full" />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">个人简介</label>
                <input v-model="profileForm.bio" type="text" class="shadcn-input w-full" />
              </div>
            </div>
            <div class="flex items-center justify-between pt-2">
              <span v-if="profileMsg" class="text-xs text-emerald-700">{{ profileMsg }}</span>
              <span v-else />
              <button type="submit" :disabled="saving" class="shadcn-btn-primary">
                {{ saving ? '保存中...' : '保存资料' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Masked Integration Tokens (Read-Only + 1-Click Copy) -->
        <div class="shadcn-card p-6 space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-semibold text-zinc-950">分享与集成密钥</h3>
              <p class="text-xs text-zinc-500 mt-0.5">已脱敏展示，支持一键复制或点击顶部「重置密钥」吊销</p>
            </div>
          </div>
          <div class="space-y-2 text-xs">
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
              <div class="min-w-0">
                <div class="text-zinc-500">公开档期分享 Token</div>
                <div class="font-mono text-zinc-900 mt-0.5 truncate">{{ maskToken(data.user.shareToken) }}</div>
              </div>
              <button
                v-if="data.user.shareToken"
                type="button"
                class="shadcn-btn-outline h-7 px-2.5 text-xs shrink-0"
                @click="copyToken(data.user.shareToken, '公开档期 Token')"
              >
                <Copy class="w-3.5 h-3.5" /> 复制
              </button>
            </div>
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
              <div class="min-w-0">
                <div class="text-zinc-500">苹果日历订阅 Token</div>
                <div class="font-mono text-zinc-900 mt-0.5 truncate">{{ maskToken(data.user.calendarToken) }}</div>
              </div>
              <button
                v-if="data.user.calendarToken"
                type="button"
                class="shadcn-btn-outline h-7 px-2.5 text-xs shrink-0"
                @click="copyToken(data.user.calendarToken, '日历订阅 Token')"
              >
                <Copy class="w-3.5 h-3.5" /> 复制
              </button>
            </div>
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
              <div class="min-w-0">
                <div class="text-zinc-500">iPhone 快捷指令密钥</div>
                <div class="font-mono text-zinc-900 mt-0.5 truncate">{{ maskToken(data.user.shortcutToken) }}</div>
              </div>
              <button
                v-if="data.user.shortcutToken"
                type="button"
                class="shadcn-btn-outline h-7 px-2.5 text-xs shrink-0"
                @click="copyToken(data.user.shortcutToken, '快捷指令密钥')"
              >
                <Copy class="w-3.5 h-3.5" /> 复制
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- In-App Uploads Lightbox -->
    <transition name="admin-modal">
      <div
        v-if="activeUploadFile"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
      >
        <div class="fixed inset-0 bg-black/80 backdrop-blur-sm" @click="uploadLightboxIdx = -1" />
        <div class="admin-modal-panel relative z-10 w-full max-w-3xl flex flex-col items-center gap-3">
          <div class="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-white text-xs">
            <span class="font-mono truncate">{{ activeUploadFile.filename }} ({{ uploadLightboxIdx + 1 }} / {{ data.uploads.length }})</span>
            <div class="flex items-center gap-2 shrink-0">
              <a
                :href="safeUploadUrl(activeUploadFile.url)"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20"
              >
                <ExternalLink class="w-3.5 h-3.5" /> 原图
              </a>
              <button
                type="button"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/20 text-red-300 hover:bg-red-500/35"
                @click="deleteUpload(activeUploadFile.id)"
              >
                删除
              </button>
              <button type="button" class="p-1 rounded-md bg-white/10 hover:bg-white/20" @click="uploadLightboxIdx = -1">
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>
          <div class="relative w-full flex items-center justify-center">
            <button
              v-if="data.uploads.length > 1"
              type="button"
              class="absolute left-2 z-20 p-2 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15"
              @click="stepUploadLightbox(-1)"
            >
              <ChevronLeft class="w-5 h-5" />
            </button>
            <img :src="safeUploadUrl(activeUploadFile.url)" :alt="activeUploadFile.filename" class="max-h-[72vh] max-w-full rounded-xl object-contain shadow-2xl bg-black/40" />
            <button
              v-if="data.uploads.length > 1"
              type="button"
              class="absolute right-2 z-20 p-2 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15"
              @click="stepUploadLightbox(1)"
            >
              <ChevronRight class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- ==================== CRUD MODALS (Spring AdminModal) ==================== -->

    <!-- Order Modal -->
    <AdminModal v-model:open="orderModal.open" :title="orderModal.id ? '编辑订单' : '新建订单'" max-width-class="max-w-lg" :busy="saving">
      <form class="space-y-3" @submit.prevent="saveOrder">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">客户姓名 *</label>
            <input v-model="orderModal.clientName" required class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">客户电话</label>
            <input v-model="orderModal.clientPhone" class="shadcn-input w-full" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">服务标题 *</label>
          <input v-model="orderModal.title" required class="shadcn-input w-full" placeholder="例如: 新娘全天跟妆" />
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">档期日期 *</label>
            <input v-model="orderModal.serviceDate" type="date" required class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">开始时间</label>
            <input v-model="orderModal.startTime" type="time" class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">结束时间</label>
            <input v-model="orderModal.endTime" type="time" class="shadcn-input w-full" />
          </div>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">状态</label>
            <select v-model="orderModal.status" class="shadcn-input w-full">
              <option value="RESERVED">已预约</option>
              <option value="LOCKED">已锁档</option>
              <option value="COMPLETED">已完成</option>
              <option value="SETTLED">已结清</option>
              <option value="CANCELLED">已取消</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">订单总价 (¥)</label>
            <input v-model.number="orderModal.totalAmount" type="number" step="0.01" min="0" class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">已收金额 (¥)</label>
            <input v-model.number="orderModal.depositPaid" type="number" step="0.01" min="0" class="shadcn-input w-full" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">服务地点</label>
          <input v-model="orderModal.location" class="shadcn-input w-full" />
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">备注</label>
          <textarea v-model="orderModal.notes" rows="2" class="shadcn-input w-full h-auto py-2" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="orderModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存订单' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Payment Modal -->
    <AdminModal v-model:open="paymentModal.open" :title="paymentModal.id ? '编辑收款流水' : '新增收款流水'" :busy="saving">
      <form class="space-y-3" @submit.prevent="savePayment">
        <div v-if="!paymentModal.id">
          <label class="block text-xs font-medium text-zinc-700 mb-1">关联订单 *</label>
          <select v-model="paymentModal.orderId" required class="shadcn-input w-full" @change="onPaymentOrderChange">
            <option v-for="o in activeOrders" :key="o.id" :value="o.id">
              {{ o.serviceDate }} · {{ o.clientName }} · {{ o.title }} (待收 ¥{{ fmtMoney(o.balanceDue) }})
            </option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">金额 (¥) *</label>
            <input v-model.number="paymentModal.amount" type="number" step="0.01" min="0.01" required class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">类型</label>
            <select v-model="paymentModal.type" class="shadcn-input w-full">
              <option value="DEPOSIT">定金 (DEPOSIT)</option>
              <option value="BALANCE">尾款 (BALANCE)</option>
              <option value="REFERRAL">其他 (REFERRAL)</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">收款渠道</label>
            <select v-model="paymentModal.channel" class="shadcn-input w-full">
              <option value="WECHAT">微信</option>
              <option value="ALIPAY">支付宝</option>
              <option value="BANK">银行卡</option>
              <option value="CASH">现金</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">收款日期</label>
            <input v-model="paymentModal.paidDate" type="date" class="shadcn-input w-full" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">备注</label>
          <input v-model="paymentModal.note" class="shadcn-input w-full" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="paymentModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存收款' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Expense Modal -->
    <AdminModal v-model:open="expenseModal.open" :title="expenseModal.id ? '编辑开支' : '新增开支'" :busy="saving">
      <form class="space-y-3" @submit.prevent="saveExpense">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">分类</label>
            <select v-model="expenseModal.category" class="shadcn-input w-full">
              <option v-for="cat in expenseCategoryOptions" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">金额 (¥) *</label>
            <input v-model.number="expenseModal.amount" type="number" step="0.01" min="0.01" required class="shadcn-input w-full" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">发生日期</label>
          <input v-model="expenseModal.date" type="date" class="shadcn-input w-full" />
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">备注</label>
          <input v-model="expenseModal.note" class="shadcn-input w-full" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="expenseModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存开支' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Client Modal -->
    <AdminModal v-model:open="clientModal.open" :title="clientModal.id ? '编辑客户' : '新增客户'" :busy="saving">
      <form class="space-y-3" @submit.prevent="saveClient">
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">客户姓名 *</label>
          <input v-model="clientModal.name" required class="shadcn-input w-full" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">手机号</label>
            <input v-model="clientModal.phone" class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">微信号</label>
            <input v-model="clientModal.wechat" class="shadcn-input w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">客源渠道</label>
            <input v-model="clientModal.source" class="shadcn-input w-full" placeholder="小红书/转介绍" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">肤质</label>
            <input v-model="clientModal.skinType" class="shadcn-input w-full" placeholder="干皮/油皮/混油" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="clientModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存客户' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Package Modal -->
    <AdminModal v-model:open="packageModal.open" :title="packageModal.id ? '编辑套餐' : '新增套餐'" :busy="saving">
      <form class="space-y-3" @submit.prevent="savePackage">
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">套餐名称 *</label>
          <input v-model="packageModal.name" required class="shadcn-input w-full" />
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">分类</label>
            <select v-model="packageModal.category" class="shadcn-input w-full">
              <option value="MAIN">主套餐</option>
              <option value="EXTRA">加项</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">价格 (¥) *</label>
            <input v-model.number="packageModal.price" type="number" step="0.01" min="0" required class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">时长(分)</label>
            <input v-model.number="packageModal.defaultDurationMin" type="number" min="0" class="shadcn-input w-full" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">描述</label>
          <textarea v-model="packageModal.description" rows="2" class="shadcn-input w-full h-auto py-2" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="packageModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存套餐' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Reminder Modal -->
    <AdminModal v-model:open="reminderModal.open" :title="reminderModal.id ? '编辑提醒' : '新增提醒'" :busy="saving">
      <form class="space-y-3" @submit.prevent="saveReminder">
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">提醒标题 *</label>
          <input v-model="reminderModal.title" required class="shadcn-input w-full" />
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">日期 *</label>
            <input v-model="reminderModal.solarDate" type="date" required class="shadcn-input w-full" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">历法</label>
            <select v-model="reminderModal.calendarType" class="shadcn-input w-full">
              <option value="SOLAR">公历</option>
              <option value="LUNAR">农历</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">重复方式</label>
            <select v-model="reminderModal.repeatType" class="shadcn-input w-full">
              <option value="NONE">单次</option>
              <option value="MONTHLY">每月</option>
              <option value="YEARLY">每年</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">备注</label>
          <input v-model="reminderModal.note" class="shadcn-input w-full" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="reminderModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存提醒' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Session Device Label Modal -->
    <AdminModal v-model:open="sessionLabelModal.open" title="设置设备备注" max-width-class="max-w-sm" :busy="saving">
      <form class="space-y-4" @submit.prevent="saveSessionLabel">
        <input v-model="sessionLabelModal.label" type="text" maxlength="32" class="shadcn-input w-full" placeholder="输入设备备注名（留空清除）..." />
        <div class="flex justify-end gap-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="sessionLabelModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '保存中...' : '保存备注' }}</button>
        </div>
      </form>
    </AdminModal>

    <!-- Inline Reset Password Modal -->
    <AdminModal
      v-model:open="resetPwdModal.open"
      title="重置账号密码"
      subtitle="重置后该账号全部在线设备将被强制下线"
      max-width-class="max-w-sm"
      :busy="saving"
    >
      <form class="space-y-4" @submit.prevent="submitResetPwd">
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">新密码 *</label>
          <input v-model="resetPwdModal.newPassword" type="password" required minlength="6" autocomplete="new-password" class="shadcn-input w-full" placeholder="至少 6 位" />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" :disabled="saving" class="shadcn-btn-outline" @click="resetPwdModal.open = false">取消</button>
          <button type="submit" :disabled="saving" class="shadcn-btn-primary">{{ saving ? '重置中...' : '确认重置' }}</button>
        </div>
      </form>
    </AdminModal>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import dayjs from 'dayjs';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import AdminModal from '@/components/AdminModal.vue';
import { useAdminUsersCacheStore } from '@/stores/adminUsersCache';
import { adminConfirm, adminDialogState, adminToast } from '@/composables/useAdminDialog';
import { extractAdminApiError } from '@/utils/apiError';
import { copyAdminText, safeUploadUrl } from '@/utils/safeUrl';

const VALID_TABS = new Set(['orders', 'payments', 'expenses', 'clients', 'packages', 'reminders', 'sessions', 'uploads', 'profile']);
function resolveValidTab(raw: unknown): string {
  const s = String(raw || 'orders');
  return VALID_TABS.has(s) ? s : 'orders';
}

const route = useRoute();
const router = useRouter();
const usersCache = useAdminUsersCacheStore();
const userId = computed(() => String(route.params.id));

const loading = ref(true);
const loadError = ref('');
const saving = ref(false);
const data = ref<any>(null);
const activeTab = ref(resolveValidTab(route.query.tab));
const orderSearch = ref('');
const profileMsg = ref('');
const tabStripRef = ref<HTMLElement | null>(null);
const tabIndicator = reactive({ left: 0, width: 0 });
const uploadLightboxIdx = ref(-1);

let dataReqSeq = 0;
let dataAbortCtrl: AbortController | null = null;

function selectTab(key: string) {
  if (activeTab.value === key) return;
  activeTab.value = key;
  void router.replace({ query: { ...route.query, tab: key } });
}

async function syncTabIndicator() {
  await nextTick();
  const strip = tabStripRef.value;
  if (!strip) return;
  const btn = strip.querySelector(`[data-tab-key="${activeTab.value}"]`) as HTMLElement | null;
  if (btn) {
    tabIndicator.left = btn.offsetLeft;
    tabIndicator.width = btn.offsetWidth;
  }
}

watch([activeTab, () => Boolean(data.value)], () => {
  void syncTabIndicator();
});

const profileForm = reactive({ studioName: '', phone: '', monthlyTarget: 20000, bio: '' });

const orderModal = reactive({
  open: false,
  id: '',
  clientName: '',
  clientPhone: '',
  title: '',
  serviceDate: dayjs().format('YYYY-MM-DD'),
  startTime: '06:00',
  endTime: '14:00',
  location: '',
  status: 'RESERVED',
  totalAmount: 0,
  depositPaid: 0,
  notes: '',
});

const paymentModal = reactive({
  open: false,
  id: '',
  orderId: '',
  amount: 0,
  type: 'DEPOSIT',
  channel: 'WECHAT',
  paidDate: dayjs().format('YYYY-MM-DD'),
  note: '',
});

const DEFAULT_EXPENSE_CATEGORIES = ['耗材采购', '交通打车', '助理费用', '推广返点', '工作室杂费', '其他'];
const expenseModal = reactive({
  open: false,
  id: '',
  category: '耗材采购',
  amount: 0,
  date: dayjs().format('YYYY-MM-DD'),
  note: '',
});
const expenseCategoryOptions = computed(() => {
  const cur = expenseModal.category;
  if (cur && !DEFAULT_EXPENSE_CATEGORIES.includes(cur)) {
    return [cur, ...DEFAULT_EXPENSE_CATEGORIES];
  }
  return DEFAULT_EXPENSE_CATEGORIES;
});

const clientModal = reactive({
  open: false,
  id: '',
  name: '',
  phone: '',
  wechat: '',
  source: '',
  skinType: '',
});

const packageModal = reactive({
  open: false,
  id: '',
  name: '',
  category: 'MAIN',
  price: 0,
  defaultDurationMin: 360,
  description: '',
});

const reminderModal = reactive({
  open: false,
  id: '',
  title: '',
  solarDate: dayjs().format('YYYY-MM-DD'),
  calendarType: 'SOLAR',
  repeatType: 'NONE',
  note: '',
});

const sessionLabelModal = reactive({ open: false, sessionId: '', label: '' });
const resetPwdModal = reactive({ open: false, newPassword: '' });

const activeUploadFile = computed(() => {
  const list = data.value?.uploads || [];
  return uploadLightboxIdx.value >= 0 ? list[uploadLightboxIdx.value] || null : null;
});

function stepUploadLightbox(delta: number) {
  const len = data.value?.uploads?.length || 0;
  if (len <= 1 || uploadLightboxIdx.value < 0) return;
  uploadLightboxIdx.value = (uploadLightboxIdx.value + delta + len) % len;
}

function maskToken(t?: string | null) {
  if (!t) return '未生成';
  if (t.length <= 12) return '••••••••';
  return `${t.slice(0, 6)}••••••••••••${t.slice(-6)}`;
}

async function copyToken(token: string, label: string) {
  const ok = await copyAdminText(token);
  adminToast(ok ? `已复制${label}` : '复制失败', ok ? 'success' : 'error');
}

const tabs = computed(() => [
  { key: 'orders', label: '订单档期', count: data.value?.orders?.length },
  { key: 'payments', label: '收款流水', count: data.value?.payments?.length },
  { key: 'expenses', label: '日常开支', count: data.value?.expenses?.length },
  { key: 'clients', label: '客户档案', count: data.value?.clients?.length },
  { key: 'packages', label: '套餐模板', count: data.value?.packages?.length },
  { key: 'reminders', label: '日程提醒', count: data.value?.reminders?.length },
  { key: 'sessions', label: '在线设备', count: data.value?.sessions?.length },
  { key: 'uploads', label: '上传图片', count: data.value?.uploads?.length },
  { key: 'profile', label: '账号资料' },
]);

const activeOrders = computed(() => (data.value?.orders || []).filter((o: any) => !o.deletedAt));

const filteredOrders = computed(() => {
  const list = data.value?.orders || [];
  const q = orderSearch.value.trim().toLowerCase();
  if (!q) return list;
  return list.filter((o: any) => `${o.clientName} ${o.title} ${o.location} ${o.clientPhone || ''}`.toLowerCase().includes(q));
});

function fmtMoney(v?: number) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
function fmtDateTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm');
}
function statusLabel(s: string) {
  const map: Record<string, string> = {
    RESERVED: '已预约',
    LOCKED: '已锁档',
    COMPLETED: '已完成',
    SETTLED: '已结清',
    CANCELLED: '已取消',
  };
  return map[s] || s;
}
function paymentTypeLabel(t: string) {
  const map: Record<string, string> = { DEPOSIT: '定金', BALANCE: '尾款', REFERRAL: '其他' };
  return map[t] || t;
}
function paymentChannelLabel(c: string) {
  const map: Record<string, string> = { WECHAT: '微信', ALIPAY: '支付宝', BANK: '银行卡', CASH: '现金' };
  return map[c] || c;
}
function calendarTypeLabel(c: string) {
  const map: Record<string, string> = { SOLAR: '公历', LUNAR: '农历' };
  return map[c] || c;
}
function repeatTypeLabel(r: string) {
  const map: Record<string, string> = { NONE: '单次', MONTHLY: '每月', YEARLY: '每年' };
  return map[r] || r;
}

async function loadData() {
  const seq = ++dataReqSeq;
  dataAbortCtrl?.abort();
  dataAbortCtrl = new AbortController();
  loading.value = true;
  loadError.value = '';
  try {
    const res = await adminHttp.get(`/users/${userId.value}/data`, {
      signal: dataAbortCtrl.signal,
    });
    if (seq !== dataReqSeq) return;
    data.value = res.data;
    if (res.data?.user) {
      profileForm.studioName = res.data.user.studioName || '';
      profileForm.phone = res.data.user.phone || '';
      profileForm.monthlyTarget = Number(res.data.user.monthlyTarget || 0);
      profileForm.bio = res.data.user.bio || '';
    }
    if (uploadLightboxIdx.value >= (res.data?.uploads?.length || 0)) {
      uploadLightboxIdx.value = -1;
    }
    void syncTabIndicator();
  } catch (err: any) {
    if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
    if (seq === dataReqSeq) {
      loadError.value = extractAdminApiError(err, '加载账号数据失败，请点击重试');
      adminToast(loadError.value, 'error');
    }
  } finally {
    if (seq === dataReqSeq) loading.value = false;
  }
}

async function toggleAccountStatus() {
  const u = data.value?.user;
  if (!u) return;
  const nextDisabled = !u.disabled;
  const ok = await adminConfirm({
    title: nextDisabled ? `禁用账号 @${u.username}` : `启用账号 @${u.username}`,
    description: nextDisabled
      ? '禁用后将强制下线该账号全部在线设备，且禁止继续登录。'
      : '启用后该账号可立即恢复正常登录与使用。',
    confirmText: nextDisabled ? '确认禁用' : '确认启用',
    destructive: nextDisabled,
  });
  if (!ok) return;
  try {
    await adminHttp.patch(`/users/${userId.value}/status`, { disabled: nextDisabled });
    usersCache.invalidate();
    adminToast(nextDisabled ? `已禁用账号 @${u.username}` : `已启用账号 @${u.username}`);
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '更新账号状态失败'), 'error');
  }
}

function openResetPwdModal() {
  resetPwdModal.newPassword = '';
  resetPwdModal.open = true;
}

async function submitResetPwd() {
  if (saving.value) return;
  saving.value = true;
  try {
    await adminHttp.post(`/users/${userId.value}/reset-password`, { newPassword: resetPwdModal.newPassword });
    resetPwdModal.open = false;
    adminToast('密码已重置并强制下线其全部设备');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '重置密码失败'), 'error');
  } finally {
    saving.value = false;
  }
}

function openSessionLabelModal(s: any) {
  sessionLabelModal.sessionId = s.id;
  sessionLabelModal.label = s.deviceLabel || '';
  sessionLabelModal.open = true;
}

async function saveSessionLabel() {
  if (saving.value) return;
  saving.value = true;
  try {
    await adminHttp.patch(`/sessions/${sessionLabelModal.sessionId}/label`, { label: sessionLabelModal.label.trim() });
    sessionLabelModal.open = false;
    adminToast('设备备注已更新');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '更新设备备注失败'), 'error');
  } finally {
    saving.value = false;
  }
}

// Profile
async function saveProfile() {
  saving.value = true;
  profileMsg.value = '';
  try {
    await adminHttp.put(`/users/${userId.value}/profile`, {
      studioName: profileForm.studioName,
      phone: profileForm.phone || null,
      monthlyTarget: Number(profileForm.monthlyTarget || 0),
      bio: profileForm.bio,
    });
    usersCache.invalidate();
    profileMsg.value = '资料已更新';
    adminToast('账号基础资料已保存');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存资料失败'), 'error');
  } finally {
    saving.value = false;
  }
}

// Orders
function openOrderModal(o?: any) {
  orderModal.id = o?.id || '';
  orderModal.clientName = o?.clientName || '';
  orderModal.clientPhone = o?.clientPhone || '';
  orderModal.title = o?.title || '';
  orderModal.serviceDate = o?.serviceDate || dayjs().format('YYYY-MM-DD');
  orderModal.startTime = o?.startTime || '06:00';
  orderModal.endTime = o?.endTime || '14:00';
  orderModal.location = o?.location || '';
  orderModal.status = o?.status || 'RESERVED';
  orderModal.totalAmount = Number(o?.totalAmount || 0);
  orderModal.depositPaid = Number(o?.depositPaid || 0);
  orderModal.notes = o?.notes || '';
  orderModal.open = true;
}

async function saveOrder() {
  saving.value = true;
  try {
    const payload = {
      clientName: orderModal.clientName,
      clientPhone: orderModal.clientPhone || null,
      title: orderModal.title,
      serviceDate: orderModal.serviceDate,
      startTime: orderModal.startTime,
      endTime: orderModal.endTime,
      location: orderModal.location,
      status: orderModal.status,
      totalAmount: Number(orderModal.totalAmount || 0),
      depositPaid: Number(orderModal.depositPaid || 0),
      notes: orderModal.notes,
    };
    if (orderModal.id) {
      await adminHttp.put(`/users/${userId.value}/orders/${orderModal.id}`, payload);
    } else {
      await adminHttp.post(`/users/${userId.value}/orders`, payload);
    }
    orderModal.open = false;
    adminToast(orderModal.id ? '订单已更新' : '订单已创建');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存订单失败'), 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteOrder(o: any, hard: boolean) {
  const ok = await adminConfirm({
    title: hard ? '彻底删除订单' : '移入回收站',
    description: hard
      ? `确定彻底永久删除订单「${o.clientName} · ${o.title}」吗？此操作无法恢复。`
      : `确定将订单「${o.clientName} · ${o.title}」移入回收站吗？`,
    confirmText: hard ? '彻底删除' : '移入回收站',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/orders/${o.id}`, { params: { hard: hard ? 'true' : undefined } });
    adminToast(hard ? '订单已彻底删除' : '订单已移入回收站');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除订单失败'), 'error');
  }
}

async function restoreOrder(o: any) {
  try {
    await adminHttp.post(`/users/${userId.value}/orders/${o.id}/restore`);
    adminToast('订单已恢复');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '恢复订单失败'), 'error');
  }
}

// Payments
function onPaymentOrderChange() {
  if (paymentModal.id) return;
  const target = activeOrders.value.find((o: any) => o.id === paymentModal.orderId);
  if (target && Number(target.balanceDue || 0) > 0) {
    paymentModal.amount = Number(target.balanceDue);
    paymentModal.type = Number(target.depositPaid || 0) > 0 ? 'BALANCE' : 'DEPOSIT';
  }
}

function openQuickPaymentForOrder(o: any) {
  paymentModal.id = '';
  paymentModal.orderId = o.id;
  paymentModal.amount = Number(o.balanceDue || 0);
  paymentModal.type = Number(o.depositPaid || 0) > 0 ? 'BALANCE' : 'DEPOSIT';
  paymentModal.channel = 'WECHAT';
  paymentModal.paidDate = dayjs().format('YYYY-MM-DD');
  paymentModal.note = '超管后台补录收款';
  paymentModal.open = true;
}

function openPaymentModal(p?: any) {
  paymentModal.id = p?.id || '';
  const firstOrder = activeOrders.value[0];
  paymentModal.orderId = p?.orderId || firstOrder?.id || '';
  paymentModal.amount = p ? Number(p.amount || 0) : Number(firstOrder?.balanceDue || 0);
  paymentModal.type = p?.type || (Number(firstOrder?.depositPaid || 0) > 0 ? 'BALANCE' : 'DEPOSIT');
  paymentModal.channel = p?.channel || 'WECHAT';
  paymentModal.paidDate = p?.paidAt ? dayjs(p.paidAt).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
  paymentModal.note = p?.note || '';
  paymentModal.open = true;
}

async function savePayment() {
  saving.value = true;
  try {
    const payload = {
      orderId: paymentModal.orderId,
      amount: Number(paymentModal.amount),
      type: paymentModal.type,
      channel: paymentModal.channel,
      paidAt: paymentModal.paidDate ? new Date(`${paymentModal.paidDate}T12:00:00`).toISOString() : undefined,
      note: paymentModal.note,
    };
    if (paymentModal.id) {
      await adminHttp.put(`/users/${userId.value}/payments/${paymentModal.id}`, payload);
    } else {
      await adminHttp.post(`/users/${userId.value}/payments`, payload);
    }
    paymentModal.open = false;
    adminToast(paymentModal.id ? '收款流水已更新' : '收款流水已添加');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存收款流水失败'), 'error');
  } finally {
    saving.value = false;
  }
}

async function deletePayment(p: any) {
  const ok = await adminConfirm({
    title: '删除收款流水',
    description: `确定删除该笔 ¥${p.amount} 的收款记录吗？删除后关联订单的已实收与尾款将自动重算。`,
    confirmText: '确认删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/payments/${p.id}`);
    adminToast('收款流水已删除');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除收款流水失败'), 'error');
  }
}

// Expenses
function openExpenseModal(e?: any) {
  expenseModal.id = e?.id || '';
  expenseModal.category = e?.category || '耗材采购';
  expenseModal.amount = Number(e?.amount || 0);
  expenseModal.date = e?.incurredAt ? dayjs(e.incurredAt).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
  expenseModal.note = e?.note || '';
  expenseModal.open = true;
}

async function saveExpense() {
  saving.value = true;
  try {
    const payload = {
      category: expenseModal.category,
      amount: Number(expenseModal.amount),
      incurredAt: expenseModal.date ? new Date(`${expenseModal.date}T12:00:00`).toISOString() : undefined,
      note: expenseModal.note,
    };
    if (expenseModal.id) {
      await adminHttp.put(`/users/${userId.value}/expenses/${expenseModal.id}`, payload);
    } else {
      await adminHttp.post(`/users/${userId.value}/expenses`, payload);
    }
    expenseModal.open = false;
    adminToast(expenseModal.id ? '开支记录已更新' : '开支记录已添加');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存开支记录失败'), 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteExpense(e: any) {
  const ok = await adminConfirm({
    title: '删除开支记录',
    description: `确定删除该笔 ¥${e.amount}（${e.category}）的开支记录吗？`,
    confirmText: '确认删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/expenses/${e.id}`);
    adminToast('开支记录已删除');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除开支记录失败'), 'error');
  }
}

// Clients
function openClientModal(c?: any) {
  clientModal.id = c?.id || '';
  clientModal.name = c?.name || '';
  clientModal.phone = c?.phone || '';
  clientModal.wechat = c?.wechat || '';
  clientModal.source = c?.source || '';
  clientModal.skinType = c?.skinType || '';
  clientModal.open = true;
}

async function saveClient() {
  saving.value = true;
  try {
    const payload = {
      name: clientModal.name,
      phone: clientModal.phone || null,
      wechat: clientModal.wechat || null,
      source: clientModal.source || null,
      skinType: clientModal.skinType || null,
    };
    if (clientModal.id) {
      await adminHttp.put(`/users/${userId.value}/clients/${clientModal.id}`, payload);
    } else {
      await adminHttp.post(`/users/${userId.value}/clients`, payload);
    }
    clientModal.open = false;
    adminToast(clientModal.id ? '客户信息已更新' : '客户已创建');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存客户失败'), 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteClient(c: any) {
  const ok = await adminConfirm({
    title: '删除客户档案',
    description: `确定删除客户「${c.name}」吗？`,
    confirmText: '确认删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/clients/${c.id}`);
    adminToast('客户已删除');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除客户失败'), 'error');
  }
}

// Packages
function openPackageModal(p?: any) {
  packageModal.id = p?.id || '';
  packageModal.name = p?.name || '';
  packageModal.category = p?.category || 'MAIN';
  packageModal.price = Number(p?.price || 0);
  packageModal.defaultDurationMin = Number(p?.defaultDurationMin || 360);
  packageModal.description = p?.description || '';
  packageModal.open = true;
}

async function savePackage() {
  saving.value = true;
  try {
    const payload = {
      name: packageModal.name,
      category: packageModal.category,
      price: Number(packageModal.price),
      defaultDurationMin: Number(packageModal.defaultDurationMin),
      description: packageModal.description,
    };
    if (packageModal.id) {
      await adminHttp.put(`/users/${userId.value}/packages/${packageModal.id}`, payload);
    } else {
      await adminHttp.post(`/users/${userId.value}/packages`, payload);
    }
    packageModal.open = false;
    adminToast(packageModal.id ? '套餐已更新' : '套餐已创建');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存套餐失败'), 'error');
  } finally {
    saving.value = false;
  }
}

async function deletePackage(p: any) {
  const ok = await adminConfirm({
    title: '删除套餐模板',
    description: `确定删除套餐「${p.name}」吗？`,
    confirmText: '确认删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/packages/${p.id}`);
    adminToast('套餐已删除');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除套餐失败'), 'error');
  }
}

// Reminders
function openReminderModal(r?: any) {
  reminderModal.id = r?.id || '';
  reminderModal.title = r?.title || '';
  reminderModal.solarDate = r?.solarDate || dayjs().format('YYYY-MM-DD');
  reminderModal.calendarType = r?.calendarType || 'SOLAR';
  reminderModal.repeatType = r?.repeatType || 'NONE';
  reminderModal.note = r?.note || '';
  reminderModal.open = true;
}

async function saveReminder() {
  saving.value = true;
  try {
    const payload = {
      title: reminderModal.title,
      solarDate: reminderModal.solarDate,
      calendarType: reminderModal.calendarType,
      repeatType: reminderModal.repeatType,
      note: reminderModal.note,
    };
    if (reminderModal.id) {
      await adminHttp.put(`/users/${userId.value}/reminders/${reminderModal.id}`, payload);
    } else {
      await adminHttp.post(`/users/${userId.value}/reminders`, payload);
    }
    reminderModal.open = false;
    adminToast(reminderModal.id ? '提醒已更新' : '提醒已创建');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存提醒失败'), 'error');
  } finally {
    saving.value = false;
  }
}

async function deleteReminder(r: any) {
  const ok = await adminConfirm({
    title: '删除日程提醒',
    description: `确定删除提醒「${r.title}」吗？`,
    confirmText: '确认删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/reminders/${r.id}`);
    adminToast('提醒已删除');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除提醒失败'), 'error');
  }
}

// Sessions / Tokens / Uploads
async function kickSession(sessionId: string) {
  const ok = await adminConfirm({
    title: '强制下线设备',
    description: '确定强制下线该设备吗？下线后该 IP 下的会话将立即失效。',
    confirmText: '踢下线',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/sessions/${sessionId}`);
    adminToast('设备已强制下线');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '踢出设备失败'), 'error');
  }
}

async function kickAllSessions() {
  const ok = await adminConfirm({
    title: '踢出全部在线设备',
    description: '确定踢出该账号下的全部在线设备吗？对方需要重新输入密码登录。',
    confirmText: '全部踢出',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${userId.value}/sessions`);
    adminToast('已踢出该账号全部设备');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '操作失败'), 'error');
  }
}

async function downloadUserBackup() {
  try {
    const res = await adminHttp.get('/backup', { params: { userId: userId.value }, responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qingji-backup-${data.value?.user?.username || userId.value.slice(0, 8)}-${dayjs().format('YYYYMMDD')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    adminToast('单账号 JSON 备份已下载');
  } catch (err) {
    adminToast(extractAdminApiError(err, '导出 JSON 备份失败'), 'error');
  }
}

async function resetTokens() {
  const ok = await adminConfirm({
    title: '重置订阅与快捷指令密钥',
    description: '重置后该账号原有的日历订阅链接与 iPhone 快捷指令密钥将立即失效，需重新配置。',
    confirmText: '确认重置',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.post(`/users/${userId.value}/reset-tokens`, { types: ['calendarToken', 'shortcutToken'] });
    adminToast('密钥已重置');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '重置密钥失败'), 'error');
  }
}

async function deleteUpload(uploadId: string) {
  const ok = await adminConfirm({
    title: '永久删除图片',
    description: '确定永久删除该图片文件吗？此操作无法撤销。',
    confirmText: '永久删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/uploads/${uploadId}`);
    adminToast('图片已删除');
    await loadData();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除图片失败'), 'error');
  }
}

function closeAnyOpenModal() {
  if (saving.value) return;
  orderModal.open = false;
  paymentModal.open = false;
  expenseModal.open = false;
  clientModal.open = false;
  packageModal.open = false;
  reminderModal.open = false;
  sessionLabelModal.open = false;
  resetPwdModal.open = false;
  uploadLightboxIdx.value = -1;
}

function onLightboxKeydown(e: KeyboardEvent) {
  if (uploadLightboxIdx.value < 0 || adminDialogState.open) return;
  if (e.key === 'Escape') uploadLightboxIdx.value = -1;
  else if (e.key === 'ArrowLeft') stepUploadLightbox(-1);
  else if (e.key === 'ArrowRight') stepUploadLightbox(1);
}

watch(userId, (nextId, prevId) => {
  if (nextId && nextId !== prevId) {
    data.value = null;
    loadError.value = '';
    orderSearch.value = '';
    profileMsg.value = '';
    closeAnyOpenModal();
    activeTab.value = resolveValidTab(route.query.tab);
    void loadData();
  }
});

watch(
  () => route.query.tab,
  (tab) => {
    if (tab) activeTab.value = resolveValidTab(tab);
  }
);

onMounted(() => {
  loadData();
  window.addEventListener('keydown', onLightboxKeydown);
  window.addEventListener('resize', syncTabIndicator, { passive: true });
});

onBeforeUnmount(() => {
  dataAbortCtrl?.abort();
  window.removeEventListener('keydown', onLightboxKeydown);
  window.removeEventListener('resize', syncTabIndicator);
});
</script>
