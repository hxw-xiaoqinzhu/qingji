<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">用户与全账号数据</h1>
        <p class="text-sm text-zinc-500 mt-0.5">查看并管理所有注册账号，支持一键穿透查看每个账号下的全部业务数据</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="loading" @click="loadUsers">
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
        <button class="shadcn-btn-primary" @click="createModalOpen = true">
          <UserPlus class="w-3.5 h-3.5" />
          <span>创建账号</span>
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="shadcn-card p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <div class="relative flex-1">
        <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索用户名、工作室名称或手机号..."
          class="shadcn-input w-full pl-9"
          @input="debouncedLoad"
        />
      </div>
      <div class="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg shrink-0">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          class="px-3 py-1 rounded-md text-xs font-medium transition-colors"
          :class="statusFilter === opt.value ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-950'"
          @click="statusFilter = opt.value; loadUsers()"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Users Table -->
    <div class="shadcn-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">账号 / 工作室</th>
              <th class="py-3 px-4">状态</th>
              <th class="py-3 px-4 text-right">订单 / 客户</th>
              <th class="py-3 px-4 text-right">营收 / 实收</th>
              <th class="py-3 px-4 text-right">开支</th>
              <th class="py-3 px-4 text-right">在线设备</th>
              <th class="py-3 px-4">注册时间</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 text-sm">
            <tr v-for="u in users" :key="u.id" class="hover:bg-zinc-50/70 transition-colors">
              <td class="py-3.5 px-4">
                <div class="font-medium text-zinc-950">{{ u.studioName }}</div>
                <div class="text-xs text-zinc-500 flex items-center gap-2 mt-0.5">
                  <span class="font-mono">@{{ u.username }}</span>
                  <span v-if="u.phone">{{ u.phone }}</span>
                </div>
              </td>
              <td class="py-3.5 px-4">
                <span
                  v-if="!u.disabled"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  正常
                </span>
                <span
                  v-else
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200"
                >
                  已禁用
                </span>
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums">
                <div class="font-medium text-zinc-950">{{ u.stats.ordersCount }} 单</div>
                <div class="text-xs text-zinc-500">{{ u.stats.clientsCount }} 位客户</div>
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums">
                <div class="font-medium text-zinc-950">¥{{ fmtMoney(u.stats.revenue) }}</div>
                <div class="text-xs text-emerald-700">实收 ¥{{ fmtMoney(u.stats.received) }}</div>
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums text-zinc-600">
                ¥{{ fmtMoney(u.stats.expenses) }}
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums">
                <button
                  v-if="u.stats.activeSessionsCount > 0"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-700"
                  title="点击查看并管理该账号在线设备"
                  @click="openInspector(u.id, 'sessions')"
                >
                  <MonitorSmartphone class="w-3 h-3" />
                  {{ u.stats.activeSessionsCount }} 台
                </button>
                <span v-else class="text-xs text-zinc-400">离线</span>
              </td>
              <td class="py-3.5 px-4 text-xs text-zinc-500 tabular-nums">
                {{ fmtDate(u.createdAt) }}
              </td>
              <td class="py-3.5 px-4 text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <button class="shadcn-btn-primary h-7 px-2.5 text-xs" @click="openInspector(u.id, 'overview')">
                    <Eye class="w-3.5 h-3.5" />
                    <span>查看数据</span>
                  </button>
                  <button
                    class="shadcn-btn-outline h-7 px-2 text-xs"
                    title="重置密码"
                    @click="openResetPwd(u)"
                  >
                    <KeyRound class="w-3.5 h-3.5" />
                  </button>
                  <button
                    class="shadcn-btn-outline h-7 px-2 text-xs"
                    :class="u.disabled ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50' : 'text-amber-700 border-amber-200 hover:bg-amber-50'"
                    :title="u.disabled ? '启用账号' : '禁用并踢下线'"
                    @click="toggleStatus(u)"
                  >
                    <Ban v-if="!u.disabled" class="w-3.5 h-3.5" />
                    <CheckCircle2 v-else class="w-3.5 h-3.5" />
                  </button>
                  <button
                    class="shadcn-btn-outline h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                    title="删除账号"
                    @click="openDeleteUser(u)"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && users.length === 0">
              <td colspan="8" class="py-12 text-center text-sm text-zinc-400">没有找到匹配的账号</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ============================================================ -->
    <!-- Full Account Data Inspector Drawer                           -->
    <!-- ============================================================ -->
    <div v-if="inspectorOpen" class="fixed inset-0 z-50 flex justify-end">
      <div class="fixed inset-0 bg-black/40" @click="inspectorOpen = false" />
      <div class="relative z-10 w-full max-w-5xl bg-white h-full shadow-2xl flex flex-col border-l border-zinc-200">
        <!-- Drawer Header -->
        <div class="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0 bg-zinc-50/70">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h2 class="text-base font-semibold text-zinc-950 truncate">
                {{ inspectData?.user?.studioName || '加载中...' }}
              </h2>
              <span v-if="inspectData?.user" class="text-xs font-mono text-zinc-500">
                @{{ inspectData.user.username }}
              </span>
              <span
                v-if="inspectData?.user?.disabled"
                class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200"
              >
                已禁用
              </span>
            </div>
            <p class="text-xs text-zinc-500 mt-0.5">
              全账号数据穿透视图 · 可查看该账号下全部业务明细并管控登录设备
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              v-if="inspectData?.user"
              class="shadcn-btn-outline h-8 px-2.5 text-xs"
              @click="resetUserTokens(inspectData.user.id)"
            >
              <RefreshCw class="w-3.5 h-3.5" />
              <span>重置订阅/快捷密钥</span>
            </button>
            <button
              v-if="inspectData?.sessions?.length"
              class="shadcn-btn-outline h-8 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
              @click="kickAllForInspectedUser"
            >
              <LogOut class="w-3.5 h-3.5" />
              <span>踢出全部设备 ({{ inspectData.sessions.length }})</span>
            </button>
            <button class="p-1.5 rounded-lg hover:bg-zinc-200/70 text-zinc-500" @click="inspectorOpen = false">
              <X class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- Tabs -->
        <div class="px-6 border-b border-zinc-200 flex items-center gap-1 overflow-x-auto shrink-0 bg-white">
          <button
            v-for="tab in inspectorTabs"
            :key="tab.key"
            class="px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors"
            :class="
              inspectorTab === tab.key
                ? 'border-zinc-950 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            "
            @click="inspectorTab = tab.key"
          >
            {{ tab.label }}
            <span v-if="tab.count !== undefined" class="ml-1 text-[11px] text-zinc-400">({{ tab.count }})</span>
          </button>
        </div>

        <!-- Drawer Body -->
        <div class="flex-1 overflow-y-auto p-6 bg-[#FAFAFA]">
          <div v-if="inspectLoading" class="py-16 flex flex-col items-center justify-center text-zinc-400 gap-2">
            <Loader2 class="w-6 h-6 animate-spin" />
            <span class="text-xs">正在加载该账号全部数据...</span>
          </div>

          <template v-else-if="inspectData">
            <!-- Tab 1: Overview -->
            <div v-if="inspectorTab === 'overview'" class="space-y-4">
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div class="shadcn-card p-4">
                  <div class="text-xs text-zinc-500">总营收</div>
                  <div class="text-lg font-bold mt-1 tabular-nums">¥{{ fmtMoney(inspectData.summary.revenue) }}</div>
                </div>
                <div class="shadcn-card p-4">
                  <div class="text-xs text-zinc-500">已实收</div>
                  <div class="text-lg font-bold mt-1 tabular-nums text-emerald-700">¥{{ fmtMoney(inspectData.summary.received) }}</div>
                </div>
                <div class="shadcn-card p-4">
                  <div class="text-xs text-zinc-500">待收尾款</div>
                  <div class="text-lg font-bold mt-1 tabular-nums text-amber-700">¥{{ fmtMoney(inspectData.summary.balanceDue) }}</div>
                </div>
                <div class="shadcn-card p-4">
                  <div class="text-xs text-zinc-500">累计开支 / 净收益</div>
                  <div class="text-lg font-bold mt-1 tabular-nums">¥{{ fmtMoney(inspectData.summary.netProfit) }}</div>
                  <div class="text-[11px] text-zinc-400 tabular-nums">开支 ¥{{ fmtMoney(inspectData.summary.expenses) }}</div>
                </div>
              </div>

              <div class="shadcn-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div class="text-xs text-zinc-400">用户 ID</div>
                  <div class="font-mono text-xs mt-0.5">{{ inspectData.user.id }}</div>
                </div>
                <div>
                  <div class="text-xs text-zinc-400">手机号</div>
                  <div class="mt-0.5">{{ inspectData.user.phone || '未绑定' }}</div>
                </div>
                <div>
                  <div class="text-xs text-zinc-400">月度目标</div>
                  <div class="mt-0.5 tabular-nums">¥{{ fmtMoney(inspectData.user.monthlyTarget) }}</div>
                </div>
                <div>
                  <div class="text-xs text-zinc-400">注册时间</div>
                  <div class="mt-0.5 tabular-nums">{{ fmtDateTime(inspectData.user.createdAt) }}</div>
                </div>
                <div>
                  <div class="text-xs text-zinc-400">日历订阅密钥 (脱敏)</div>
                  <div class="font-mono text-xs mt-0.5">{{ inspectData.user.calendarTokenMasked || '未生成' }}</div>
                </div>
                <div>
                  <div class="text-xs text-zinc-400">快捷指令密钥 (脱敏)</div>
                  <div class="font-mono text-xs mt-0.5">{{ inspectData.user.shortcutTokenMasked || '未生成' }}</div>
                </div>
              </div>
            </div>

            <!-- Tab 2: Orders -->
            <div v-else-if="inspectorTab === 'orders'" class="shadcn-card overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr class="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500">
                      <th class="py-2.5 px-3">档期日期</th>
                      <th class="py-2.5 px-3">客户 / 标题</th>
                      <th class="py-2.5 px-3">状态</th>
                      <th class="py-2.5 px-3 text-right">总价</th>
                      <th class="py-2.5 px-3 text-right">已付</th>
                      <th class="py-2.5 px-3 text-right">尾款</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-zinc-100">
                    <tr v-for="o in inspectData.orders" :key="o.id" :class="{ 'opacity-50 bg-zinc-50': o.deletedAt }">
                      <td class="py-2.5 px-3 tabular-nums whitespace-nowrap">
                        <div>{{ o.serviceDate }}</div>
                        <div class="text-[11px] text-zinc-400">{{ o.startTime }}-{{ o.endTime }}</div>
                      </td>
                      <td class="py-2.5 px-3">
                        <div class="font-medium text-zinc-900">
                          {{ o.clientName }} · {{ o.title }}
                          <span v-if="o.deletedAt" class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-600">回收站</span>
                        </div>
                        <div class="text-xs text-zinc-500">{{ o.location || '未填地点' }}</div>
                      </td>
                      <td class="py-2.5 px-3 text-xs">{{ statusLabel(o.status) }}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums">¥{{ fmtMoney(o.totalAmount) }}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums text-emerald-700">¥{{ fmtMoney(o.depositPaid) }}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums text-amber-700">¥{{ fmtMoney(o.balanceDue) }}</td>
                    </tr>
                    <tr v-if="inspectData.orders.length === 0">
                      <td colspan="6" class="py-10 text-center text-zinc-400">暂无订单数据</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Tab 3: Payments -->
            <div v-else-if="inspectorTab === 'payments'" class="shadcn-card overflow-hidden">
              <table class="w-full text-left border-collapse text-sm">
                <thead>
                  <tr class="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500">
                    <th class="py-2.5 px-3">收款时间</th>
                    <th class="py-2.5 px-3">关联订单</th>
                    <th class="py-2.5 px-3">类型 / 渠道</th>
                    <th class="py-2.5 px-3 text-right">金额</th>
                    <th class="py-2.5 px-3">备注</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-100">
                  <tr v-for="p in inspectData.payments" :key="p.id">
                    <td class="py-2.5 px-3 text-xs tabular-nums">{{ fmtDateTime(p.paidAt) }}</td>
                    <td class="py-2.5 px-3">{{ p.order?.clientName }} · {{ p.order?.title }}</td>
                    <td class="py-2.5 px-3 text-xs">{{ p.type }} / {{ p.channel }}</td>
                    <td class="py-2.5 px-3 text-right tabular-nums font-medium text-emerald-700">+¥{{ fmtMoney(p.amount) }}</td>
                    <td class="py-2.5 px-3 text-xs text-zinc-500">{{ p.note || '-' }}</td>
                  </tr>
                  <tr v-if="inspectData.payments.length === 0">
                    <td colspan="5" class="py-10 text-center text-zinc-400">暂无收款流水</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab 4: Expenses -->
            <div v-else-if="inspectorTab === 'expenses'" class="shadcn-card overflow-hidden">
              <table class="w-full text-left border-collapse text-sm">
                <thead>
                  <tr class="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500">
                    <th class="py-2.5 px-3">日期</th>
                    <th class="py-2.5 px-3">分类</th>
                    <th class="py-2.5 px-3 text-right">金额</th>
                    <th class="py-2.5 px-3">备注</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-100">
                  <tr v-for="e in inspectData.expenses" :key="e.id">
                    <td class="py-2.5 px-3 text-xs tabular-nums">{{ fmtDateTime(e.incurredAt) }}</td>
                    <td class="py-2.5 px-3">
                      <span class="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 text-xs">{{ e.category }}</span>
                    </td>
                    <td class="py-2.5 px-3 text-right tabular-nums font-medium text-red-600">-¥{{ fmtMoney(e.amount) }}</td>
                    <td class="py-2.5 px-3 text-xs text-zinc-600">{{ e.note || '-' }}</td>
                  </tr>
                  <tr v-if="inspectData.expenses.length === 0">
                    <td colspan="4" class="py-10 text-center text-zinc-400">暂无开支记录</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab 5: Clients & Packages & Reminders -->
            <div v-else-if="inspectorTab === 'assets'" class="space-y-4">
              <div class="shadcn-card p-4">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                  客户档案 ({{ inspectData.clients.length }})
                </h3>
                <div class="divide-y divide-zinc-100 text-sm">
                  <div v-for="c in inspectData.clients" :key="c.id" class="py-2 flex items-center justify-between">
                    <div>
                      <span class="font-medium">{{ c.name }}</span>
                      <span v-if="c.phone" class="ml-2 text-xs text-zinc-500">{{ c.phone }}</span>
                      <span v-if="c.wechat" class="ml-2 text-xs text-zinc-400">微信: {{ c.wechat }}</span>
                    </div>
                    <span class="text-xs text-zinc-500">{{ c._count?.orders || 0 }} 单</span>
                  </div>
                  <div v-if="inspectData.clients.length === 0" class="py-4 text-center text-xs text-zinc-400">暂无客户</div>
                </div>
              </div>

              <div class="shadcn-card p-4">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                  套餐模板 ({{ inspectData.packages.length }})
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div v-for="pkg in inspectData.packages" :key="pkg.id" class="p-3 rounded-lg border border-zinc-200 bg-zinc-50/50">
                    <div class="flex items-center justify-between">
                      <span class="font-medium text-sm">{{ pkg.name }}</span>
                      <span class="font-semibold text-sm tabular-nums">¥{{ fmtMoney(pkg.price) }}</span>
                    </div>
                    <div class="text-xs text-zinc-500 mt-1">{{ pkg.description || '无描述' }}</div>
                  </div>
                </div>
              </div>

              <div class="shadcn-card p-4">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                  日程提醒 ({{ inspectData.reminders.length }})
                </h3>
                <div class="divide-y divide-zinc-100 text-sm">
                  <div v-for="r in inspectData.reminders" :key="r.id" class="py-2 flex items-center justify-between">
                    <div>
                      <span class="font-medium">{{ r.title }}</span>
                      <span class="ml-2 text-xs text-zinc-500">{{ r.solarDate }} ({{ r.calendarType }})</span>
                    </div>
                    <span class="text-xs text-zinc-400">{{ r.repeatType }}</span>
                  </div>
                  <div v-if="inspectData.reminders.length === 0" class="py-4 text-center text-xs text-zinc-400">暂无提醒</div>
                </div>
              </div>
            </div>

            <!-- Tab 6: Sessions -->
            <div v-else-if="inspectorTab === 'sessions'" class="shadcn-card overflow-hidden">
              <table class="w-full text-left border-collapse text-sm">
                <thead>
                  <tr class="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500">
                    <th class="py-2.5 px-3">设备信息</th>
                    <th class="py-2.5 px-3">IP 地址</th>
                    <th class="py-2.5 px-3">最近活跃</th>
                    <th class="py-2.5 px-3 text-right">操作</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-100">
                  <tr v-for="s in inspectData.sessions" :key="s.id">
                    <td class="py-2.5 px-3 font-medium">{{ s.deviceInfo }}</td>
                    <td class="py-2.5 px-3 font-mono text-xs text-zinc-600">{{ s.ip }}</td>
                    <td class="py-2.5 px-3 text-xs tabular-nums text-zinc-500">{{ fmtDateTime(s.lastActiveAt) }}</td>
                    <td class="py-2.5 px-3 text-right">
                      <button
                        class="shadcn-btn-outline h-7 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                        @click="kickSingleSession(s.id)"
                      >
                        踢下线
                      </button>
                    </td>
                  </tr>
                  <tr v-if="inspectData.sessions.length === 0">
                    <td colspan="4" class="py-10 text-center text-zinc-400">该账号当前无在线设备</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Tab 7: Uploads -->
            <div v-else-if="inspectorTab === 'uploads'" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              <div v-for="f in inspectData.uploads" :key="f.id" class="shadcn-card overflow-hidden flex flex-col">
                <a :href="f.url" target="_blank" class="aspect-square bg-zinc-100 overflow-hidden block">
                  <img :src="f.url" class="w-full h-full object-cover" loading="lazy" />
                </a>
                <div class="p-2.5 flex items-center justify-between gap-2 text-xs">
                  <span class="text-zinc-500 tabular-nums">{{ (f.size / 1024).toFixed(1) }} KB</span>
                  <button class="text-red-600 hover:underline" @click="deleteInspectedUpload(f.id)">删除</button>
                </div>
              </div>
              <div v-if="inspectData.uploads.length === 0" class="col-span-full py-12 text-center text-sm text-zinc-400">
                该账号暂无上传图片
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Create User Modal -->
    <div v-if="createModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/40" @click="createModalOpen = false" />
      <div class="relative z-10 w-full max-w-md shadcn-card p-6 bg-white">
        <h3 class="text-base font-semibold text-zinc-950">手动创建新账号</h3>
        <p class="text-xs text-zinc-500 mt-1">即使关闭了公开注册，超管仍可在此为新化妆师开通账号</p>
        <form class="space-y-3.5 mt-4" @submit.prevent="submitCreateUser">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">登录用户名 *</label>
            <input v-model="createForm.username" type="text" required minlength="2" class="shadcn-input w-full" placeholder="例如: studio_anna" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">初始密码 *</label>
            <input v-model="createForm.password" type="text" required minlength="6" class="shadcn-input w-full" placeholder="至少 6 位" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">工作室名称</label>
            <input v-model="createForm.studioName" type="text" class="shadcn-input w-full" placeholder="晴记工作室" />
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">手机号（可选）</label>
            <input v-model="createForm.phone" type="text" class="shadcn-input w-full" placeholder="选填" />
          </div>
          <div v-if="modalError" class="text-xs text-red-600">{{ modalError }}</div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" class="shadcn-btn-outline" @click="createModalOpen = false">取消</button>
            <button type="submit" :disabled="modalSubmitting" class="shadcn-btn-primary">
              {{ modalSubmitting ? '创建中...' : '确认创建' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Reset Password Modal -->
    <div v-if="resetPwdTarget" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/40" @click="resetPwdTarget = null" />
      <div class="relative z-10 w-full max-w-md shadcn-card p-6 bg-white">
        <h3 class="text-base font-semibold text-zinc-950">重置账号密码</h3>
        <p class="text-xs text-zinc-500 mt-1">
          重置 <span class="font-mono font-medium text-zinc-900">@{{ resetPwdTarget.username }}</span> 的密码后，该账号所有在线设备将被强制下线。
        </p>
        <form class="space-y-4 mt-4" @submit.prevent="submitResetPwd">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">新密码 *</label>
            <input v-model="newPwdValue" type="text" required minlength="6" class="shadcn-input w-full" placeholder="输入 6 位以上新密码" />
          </div>
          <div v-if="modalError" class="text-xs text-red-600">{{ modalError }}</div>
          <div class="flex justify-end gap-2">
            <button type="button" class="shadcn-btn-outline" @click="resetPwdTarget = null">取消</button>
            <button type="submit" :disabled="modalSubmitting" class="shadcn-btn-primary">确认重置</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Permanent Delete User Modal -->
    <div v-if="deleteTarget" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/40" @click="deleteTarget = null" />
      <div class="relative z-10 w-full max-w-md shadcn-card p-6 bg-white">
        <h3 class="text-base font-semibold text-red-600">危险操作 · 永久删除账号</h3>
        <p class="text-xs text-zinc-600 mt-1.5 leading-relaxed">
          将永久删除 <span class="font-mono font-semibold text-zinc-950">{{ deleteTarget.username }}</span> 及其名下所有订单、收支、客户、提醒与上传图片，无法恢复！
        </p>
        <form class="space-y-4 mt-4" @submit.prevent="submitDeleteUser">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">
              请输入用户名 <span class="font-mono font-semibold">{{ deleteTarget.username }}</span> 以确认删除
            </label>
            <input v-model="deleteConfirmInput" type="text" required class="shadcn-input w-full" :placeholder="deleteTarget.username" />
          </div>
          <div v-if="modalError" class="text-xs text-red-600">{{ modalError }}</div>
          <div class="flex justify-end gap-2">
            <button type="button" class="shadcn-btn-outline" @click="deleteTarget = null">取消</button>
            <button
              type="submit"
              :disabled="modalSubmitting || deleteConfirmInput !== deleteTarget.username"
              class="shadcn-btn-destructive"
            >
              永久删除
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import dayjs from 'dayjs';
import {
  Ban,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  LogOut,
  MonitorSmartphone,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';

const route = useRoute();
const loading = ref(false);
const users = ref<any[]>([]);
const searchQuery = ref('');
const statusFilter = ref<'all' | 'active' | 'disabled'>('all');

const statusOptions: Array<{ value: 'all' | 'active' | 'disabled'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '正常' },
  { value: 'disabled', label: '已禁用' },
];

// Inspector state
const inspectorOpen = ref(false);
const inspectLoading = ref(false);
const inspectUserId = ref('');
const inspectData = ref<any>(null);
const inspectorTab = ref('overview');

const inspectorTabs = computed(() => [
  { key: 'overview', label: '概览' },
  { key: 'orders', label: '订单档期', count: inspectData.value?.orders?.length },
  { key: 'payments', label: '收款流水', count: inspectData.value?.payments?.length },
  { key: 'expenses', label: '日常开支', count: inspectData.value?.expenses?.length },
  { key: 'assets', label: '客户/套餐/提醒', count: inspectData.value?.clients?.length },
  { key: 'sessions', label: '在线设备', count: inspectData.value?.sessions?.length },
  { key: 'uploads', label: '上传图片', count: inspectData.value?.uploads?.length },
]);

// Modals
const createModalOpen = ref(false);
const createForm = reactive({ username: '', password: '', studioName: '', phone: '' });
const resetPwdTarget = ref<any>(null);
const newPwdValue = ref('');
const deleteTarget = ref<any>(null);
const deleteConfirmInput = ref('');
const modalSubmitting = ref(false);
const modalError = ref('');

let searchTimer: ReturnType<typeof setTimeout> | null = null;
function debouncedLoad() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadUsers(), 250);
}

function fmtMoney(v?: number) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
function fmtDate(t: string) {
  return dayjs(t).format('YYYY-MM-DD');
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

async function loadUsers() {
  loading.value = true;
  try {
    const { data } = await adminHttp.get('/users', {
      params: { q: searchQuery.value.trim(), status: statusFilter.value },
    });
    users.value = data.users || [];
  } finally {
    loading.value = false;
  }
}

async function openInspector(userId: string, initialTab = 'overview') {
  inspectUserId.value = userId;
  inspectorTab.value = initialTab;
  inspectorOpen.value = true;
  inspectLoading.value = true;
  inspectData.value = null;
  try {
    const { data } = await adminHttp.get(`/users/${userId}/data`);
    inspectData.value = data;
  } finally {
    inspectLoading.value = false;
  }
}

async function kickSingleSession(sessionId: string) {
  if (!window.confirm('确定要强制下线该设备吗？')) return;
  await adminHttp.delete(`/sessions/${sessionId}`);
  await openInspector(inspectUserId.value, 'sessions');
  loadUsers();
}

async function kickAllForInspectedUser() {
  if (!window.confirm('确定要将该账号所有在线设备全部强制下线吗？')) return;
  await adminHttp.delete(`/users/${inspectUserId.value}/sessions`);
  await openInspector(inspectUserId.value, 'sessions');
  loadUsers();
}

async function resetUserTokens(userId: string) {
  if (!window.confirm('确定重置该账号的日历订阅密钥与快捷指令密钥？旧链接将立即失效。')) return;
  await adminHttp.post(`/users/${userId}/reset-tokens`, { types: ['calendarToken', 'shortcutToken'] });
  await openInspector(userId, inspectorTab.value);
}

async function deleteInspectedUpload(uploadId: string) {
  if (!window.confirm('确定永久删除该图片？')) return;
  await adminHttp.delete(`/uploads/${uploadId}`);
  await openInspector(inspectUserId.value, 'uploads');
  loadUsers();
}

async function toggleStatus(u: any) {
  const nextDisabled = !u.disabled;
  const msg = nextDisabled
    ? `确定禁用账号 @${u.username} 吗？禁用后将立即踢出其全部在线设备且无法再登录。`
    : `确定重新启用账号 @${u.username} 吗？`;
  if (!window.confirm(msg)) return;
  await adminHttp.patch(`/users/${u.id}/status`, { disabled: nextDisabled });
  loadUsers();
}

async function submitCreateUser() {
  modalError.value = '';
  modalSubmitting.value = true;
  try {
    await adminHttp.post('/users', {
      username: createForm.username.trim(),
      password: createForm.password,
      studioName: createForm.studioName.trim() || undefined,
      phone: createForm.phone.trim() || null,
    });
    createModalOpen.value = false;
    createForm.username = '';
    createForm.password = '';
    createForm.studioName = '';
    createForm.phone = '';
    loadUsers();
  } catch (err: any) {
    modalError.value = err?.response?.data?.error || '创建失败';
  } finally {
    modalSubmitting.value = false;
  }
}

function openResetPwd(u: any) {
  resetPwdTarget.value = u;
  newPwdValue.value = '';
  modalError.value = '';
}

async function submitResetPwd() {
  if (!resetPwdTarget.value) return;
  modalError.value = '';
  modalSubmitting.value = true;
  try {
    await adminHttp.post(`/users/${resetPwdTarget.value.id}/reset-password`, { newPassword: newPwdValue.value });
    resetPwdTarget.value = null;
    loadUsers();
  } catch (err: any) {
    modalError.value = err?.response?.data?.error || '重置失败';
  } finally {
    modalSubmitting.value = false;
  }
}

function openDeleteUser(u: any) {
  deleteTarget.value = u;
  deleteConfirmInput.value = '';
  modalError.value = '';
}

async function submitDeleteUser() {
  if (!deleteTarget.value) return;
  modalError.value = '';
  modalSubmitting.value = true;
  try {
    await adminHttp.delete(`/users/${deleteTarget.value.id}`, {
      data: { confirmUsername: deleteConfirmInput.value },
    });
    deleteTarget.value = null;
    loadUsers();
  } catch (err: any) {
    modalError.value = err?.response?.data?.error || '删除失败';
  } finally {
    modalSubmitting.value = false;
  }
}

onMounted(async () => {
  await loadUsers();
  const inspectId = typeof route.query.inspect === 'string' ? route.query.inspect : '';
  if (inspectId) {
    openInspector(inspectId, 'overview');
  }
});
</script>
