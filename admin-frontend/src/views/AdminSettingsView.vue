<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">系统配置、运维与风控审计</h1>
        <p class="text-sm text-zinc-500 mt-0.5">动态配置全站公告与维护模式、一键备份与数据体检、吊销超管会话并查看风控日志</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="backingUp" @click="downloadGlobalBackup">
          <Download class="w-4 h-4 shrink-0" />
          <span>{{ backingUp ? '打包中...' : '导出全库 JSON 备份' }}</span>
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <!-- Dynamic System Config -->
      <div class="shadcn-card p-6">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold text-zinc-950">平台动态配置 & 全站公告</h2>
            <p class="text-xs text-zinc-500 mt-0.5">保存后 5 秒内在全站生效，无需重启服务</p>
          </div>
          <span
            v-if="hasUnsavedConfig"
            class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 shrink-0"
          >
            有未保存修改
          </span>
        </div>

        <div v-if="loadingConfig" class="space-y-4 mt-5">
          <div class="flex items-center justify-between py-2 border-b border-zinc-100">
            <div class="space-y-1.5">
              <div class="shadcn-skeleton h-4 w-24" />
              <div class="shadcn-skeleton h-3 w-48" />
            </div>
            <div class="shadcn-skeleton h-6 w-11 rounded-full" />
          </div>
          <div class="space-y-1.5">
            <div class="shadcn-skeleton h-3 w-36" />
            <div class="shadcn-skeleton h-9 w-full rounded-lg" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="shadcn-skeleton h-9 w-full rounded-lg" />
            <div class="shadcn-skeleton h-9 w-full rounded-lg" />
          </div>
        </div>

        <form v-else class="space-y-4 mt-5 admin-fade-in" @submit.prevent="saveConfig">
          <div class="flex items-center justify-between py-2 border-b border-zinc-100">
            <div>
              <div class="text-sm font-medium text-zinc-900">开放公开注册</div>
              <div class="text-xs text-zinc-500">关闭后仅超管可在后台手动开通新账号</div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="config.allowPublicRegister"
              class="w-11 h-6 rounded-full transition-colors relative shrink-0"
              :class="config.allowPublicRegister ? 'bg-zinc-900' : 'bg-zinc-200'"
              @click="config.allowPublicRegister = !config.allowPublicRegister"
            >
              <span
                class="block w-5 h-5 rounded-full shadcn-switch-knob shadow-xs transition-transform absolute top-0.5"
                :class="config.allowPublicRegister ? 'translate-x-5' : 'translate-x-0.5'"
              />
            </button>
          </div>

          <div class="flex items-center justify-between py-2 border-b border-zinc-100">
            <div>
              <div class="text-sm font-medium text-zinc-900">全站维护模式</div>
              <div class="text-xs text-zinc-500">开启后手机端将显示维护提示遮罩（不影响超管后台）</div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="config.maintenanceMode"
              class="w-11 h-6 rounded-full transition-colors relative shrink-0"
              :class="config.maintenanceMode ? 'bg-red-600' : 'bg-zinc-200'"
              @click="config.maintenanceMode = !config.maintenanceMode"
            >
              <span
                class="block w-5 h-5 rounded-full shadcn-switch-knob shadow-xs transition-transform absolute top-0.5"
                :class="config.maintenanceMode ? 'translate-x-5' : 'translate-x-0.5'"
              />
            </button>
          </div>

          <div v-if="config.maintenanceMode" class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">维护提示文案</label>
            <input v-model="config.maintenanceMessage" type="text" class="shadcn-input w-full" placeholder="系统正在例行升级维护中，请稍后再试" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">全站顶部公告栏（留空不显示）</label>
            <input v-model="config.siteAnnouncement" type="text" class="shadcn-input w-full" placeholder="例如：本周日凌晨 2:00 进行例行数据备份" />
          </div>

          <!-- Global Holiday Theme Control -->
          <div class="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div>
                <div class="text-xs font-semibold text-zinc-900">H5 主题皮肤 & 节日换装控制</div>
                <div class="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
                  分布：{{ themeDistributionSummary }}
                </div>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div class="space-y-1">
                <label class="block text-[11.5px] font-medium text-zinc-700">全站默认 / 节日主题</label>
                <select v-model="config.defaultTheme" class="shadcn-input w-full">
                  <option value="light">☀️ 极简白（默认）</option>
                  <option value="dark">🌙 曜石黑</option>
                  <option value="mint">🌿 嫩绿清风</option>
                  <option value="oatmeal">☕ 燕麦拿铁</option>
                  <option value="ocean">🌊 海盐晴蓝</option>
                  <option value="lavender">🪻 烟雾芋紫</option>
                  <option value="butter">🧈 日系黄油</option>
                  <option value="forest">🌲 暗夜松林</option>
                  <option value="sakura">🌸 春日樱吹雪（限定）</option>
                  <option value="starlight">✨ 仲夏星河（限定）</option>
                  <option value="christmas">🎄 圣诞限定</option>
                  <option value="cny">🧧 春节限定</option>
                </select>
              </div>
              <div class="flex items-center justify-between pt-3 sm:pt-4">
                <div>
                  <div class="text-xs font-medium text-zinc-900">强制全站统一主题</div>
                  <div class="text-[11px] text-zinc-500">开启后全员立即同步节日皮肤</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="config.forceTheme"
                  class="w-11 h-6 rounded-full transition-colors relative shrink-0"
                  :class="config.forceTheme ? 'bg-zinc-900' : 'bg-zinc-200'"
                  @click="config.forceTheme = !config.forceTheme"
                >
                  <span
                    class="block w-5 h-5 rounded-full shadcn-switch-knob shadow-xs transition-transform absolute top-0.5"
                    :class="config.forceTheme ? 'translate-x-5' : 'translate-x-0.5'"
                  />
                </button>
              </div>
            </div>
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-zinc-700">注册邀请码（留空表示不限制）</label>
            <input
              v-model="config.registerInviteCode"
              type="text"
              class="shadcn-input w-full"
              placeholder="仅公开注册开启时生效，留空则无需邀请码"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-zinc-700">单账号图片空间上限 (MB)</label>
              <input v-model.number="config.maxUploadMbPerUser" type="number" required min="5" max="500" class="shadcn-input w-full" />
            </div>
            <div class="space-y-1.5">
              <label class="block text-xs font-medium text-zinc-700">单账号图片数量上限 (张)</label>
              <input v-model.number="config.maxUploadFilesPerUser" type="number" required min="10" max="2000" class="shadcn-input w-full" />
            </div>
          </div>

          <div class="flex items-center justify-between pt-2">
            <span v-if="configSavedMsg" class="text-xs text-emerald-700 font-medium">{{ configSavedMsg }}</span>
            <span v-else />
            <button type="submit" :disabled="savingConfig" class="shadcn-btn-primary">
              {{ savingConfig ? '保存中...' : '保存系统配置' }}
            </button>
          </div>
        </form>

        <!-- Admin Console 3-Theme Visual Studio (Instant Cloud Persistence — Independent of System Config Form) -->
        <div class="mt-5 pt-5 border-t border-zinc-200 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="text-xs font-semibold text-zinc-900">超管控制台外观主题（黑白 / 圣诞星夜）</div>
              <div class="text-[11px] text-zinc-500 mt-0.5">点选即刻生效并云端同步，无需点击上方保存按钮</div>
            </div>
            <button
              v-if="adminTheme.isChristmas"
              type="button"
              class="shadcn-btn-outline h-7 px-2.5 text-[11px] shrink-0"
              @click="adminTheme.setSnowEnabled(!adminTheme.snowEnabled)"
            >
              <Snowflake class="w-3.5 h-3.5" />
              <span>{{ adminTheme.snowEnabled ? '关闭飘雪' : '开启飘雪' }}</span>
            </button>
          </div>
          <div class="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              class="rounded-xl p-2.5 text-left border-2 transition-all"
              :class="adminTheme.theme === 'light' ? 'border-zinc-900 shadow-sm' : 'border-zinc-200 opacity-85 hover:opacity-100'"
              style="background: #FFFFFF; color: #09090B;"
              @click="pickAdminTheme('light')"
            >
              <div
                class="h-10 rounded-lg p-1.5 flex flex-col justify-between mb-2"
                style="background: #F4F4F6; border: 1px solid #E4E4E7;"
              >
                <div class="flex gap-1">
                  <span class="w-4 h-1.5 rounded" style="background: #18181B;" />
                  <span class="w-6 h-1.5 rounded" style="background: #D4D4D8;" />
                </div>
                <div class="flex gap-1">
                  <span class="w-8 h-2 rounded" style="background: #E4E4E7;" />
                  <span class="w-5 h-2 rounded" style="background: #E4E4E7;" />
                </div>
              </div>
              <div class="text-xs font-semibold" style="color: #09090B;">☀️ 极简白</div>
              <div class="text-[10px] mt-0.5" style="color: #71717A;">shadcn 亮色主题</div>
            </button>

            <button
              type="button"
              class="rounded-xl p-2.5 text-left border-2 transition-all"
              :class="adminTheme.theme === 'dark' ? 'opacity-100' : 'opacity-85 hover:opacity-100'"
              :style="{
                background: '#111114',
                color: '#FAFAFA',
                borderColor: adminTheme.theme === 'dark' ? '#FFFFFF' : '#2E2E33',
                boxShadow: adminTheme.theme === 'dark' ? '0 0 0 2px rgba(255, 255, 255, 0.22)' : 'none',
              }"
              @click="pickAdminTheme('dark')"
            >
              <div
                class="h-10 rounded-lg p-1.5 flex flex-col justify-between mb-2"
                style="background: #09090B; border: 1px solid #27272A;"
              >
                <div class="flex gap-1">
                  <span class="w-4 h-1.5 rounded" style="background: #FAFAFA;" />
                  <span class="w-6 h-1.5 rounded" style="background: #3F3F46;" />
                </div>
                <div class="flex gap-1">
                  <span class="w-8 h-2 rounded" style="background: #27272A;" />
                  <span class="w-5 h-2 rounded" style="background: #27272A;" />
                </div>
              </div>
              <div class="text-xs font-semibold" style="color: #FAFAFA;">🌙 曜石黑</div>
              <div class="text-[10px] mt-0.5" style="color: #A1A1AA;">护眼暗夜极简</div>
            </button>

            <button
              type="button"
              class="relative overflow-hidden rounded-xl p-2.5 text-left border-2 transition-all"
              :class="adminTheme.theme === 'christmas' ? 'border-[#EBBF7C] shadow-md' : 'border-zinc-200 opacity-85 hover:opacity-100'"
              style="background: #171C28; color: #F5EFE8;"
              @click="pickAdminTheme('christmas')"
            >
              <div class="relative h-10 rounded-lg overflow-hidden border border-[#EBBF7C]/35 mb-2">
                <img :src="adminAsset('themes/christmas/theme-banner.jpg')" alt="" class="w-full h-full object-cover object-right" />
              </div>
              <div class="text-xs font-semibold text-[#F6EFE6]">🎄 圣诞星夜</div>
              <div class="text-[10px] text-[#EBBF7C] mt-0.5">圣诞限定 + 飘雪</div>
            </button>
          </div>
        </div>
      </div>

      <!-- Right Column: Admin Password + Diagnostics -->
      <div class="space-y-5">
        <!-- Admin Password & Session Revocation -->
        <div class="shadcn-card p-6">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-zinc-950">超管安全与会话吊销</h2>
              <p class="text-xs text-zinc-500 mt-0.5">改密或点击吊销会立即使所有旧超管 JWT 失效</p>
            </div>
            <button class="shadcn-btn-outline h-8 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:border-red-200" @click="revokeOtherAdminSessions">
              <ShieldAlert class="w-4 h-4 shrink-0" />
              <span>吊销其他超管端</span>
            </button>
          </div>

          <form class="space-y-3 mt-4" @submit.prevent="submitAdminPwd">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">当前密码</label>
                <input v-model="pwdForm.oldPassword" type="password" required class="shadcn-input w-full" />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">新密码</label>
                <input v-model="pwdForm.newPassword" type="password" required minlength="8" class="shadcn-input w-full" />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-700 mb-1">确认新密码</label>
                <input v-model="pwdForm.confirmPassword" type="password" required minlength="8" class="shadcn-input w-full" />
              </div>
            </div>
            <div v-if="pwdForm.newPassword || pwdForm.confirmPassword" class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] pt-0.5">
              <div :class="pwdForm.newPassword.length >= 8 ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
                <CheckCircle2 class="w-3.5 h-3.5 shrink-0" /> ≥ 8 位
              </div>
              <div :class="/[a-zA-Z]/.test(pwdForm.newPassword) && /[0-9]/.test(pwdForm.newPassword) ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
                <CheckCircle2 class="w-3.5 h-3.5 shrink-0" /> 字母+数字
              </div>
              <div :class="pwdForm.newPassword && pwdForm.newPassword.toLowerCase() !== 'admin' ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
                <CheckCircle2 class="w-3.5 h-3.5 shrink-0" /> 非弱口令
              </div>
              <div :class="pwdForm.newPassword && pwdForm.newPassword === pwdForm.confirmPassword ? 'text-emerald-600' : 'text-zinc-400'" class="flex items-center gap-1">
                <CheckCircle2 class="w-3.5 h-3.5 shrink-0" /> 两次一致
              </div>
            </div>
            <div class="flex items-center justify-between">
              <span v-if="pwdMsg" class="text-xs" :class="pwdIsErr ? 'text-red-600' : 'text-emerald-700'">{{ pwdMsg }}</span>
              <span v-else />
              <button type="submit" :disabled="savingPwd" class="shadcn-btn-primary h-8 px-3 text-xs">
                {{ savingPwd ? '提交中...' : '更新超管密码' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Data Consistency Diagnostics & Auto-Fix -->
        <div class="shadcn-card p-6">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-zinc-950">数据一致性体检 & 自动修复</h2>
              <p class="text-xs text-zinc-500 mt-0.5">扫描孤儿图片、订单与流水差额、过期会话与孤儿客户</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button class="shadcn-btn-outline h-8 px-2.5 text-xs" :disabled="loadingDiag" @click="runDiagnostics">
                <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loadingDiag }" />
                <span>重新扫描</span>
              </button>
              <button
                v-if="hasDiagIssues"
                class="shadcn-btn-primary h-8 px-2.5 text-xs"
                :disabled="fixingDiag"
                @click="fixAllDiagnostics"
              >
                <Wrench class="w-4 h-4 shrink-0" />
                <span>{{ fixingDiag ? '修复中...' : '一键全修复' }}</span>
              </button>
            </div>
          </div>

          <div v-if="loadingDiag && !diag" class="grid grid-cols-2 gap-2.5 mt-4">
            <div v-for="i in 4" :key="i" class="shadcn-skeleton h-14 rounded-lg" />
          </div>
          <div v-else-if="diag" class="grid grid-cols-2 gap-2.5 mt-4 text-xs admin-fade-in">
            <div class="p-3 rounded-lg border border-zinc-200 bg-zinc-50/70">
              <div class="text-zinc-500">孤儿图片文件</div>
              <div class="text-base font-semibold mt-0.5 tabular-nums" :class="diag.orphanFilesCount > 0 ? 'text-amber-700' : 'text-emerald-700'">
                {{ diag.orphanFilesCount }} 张
              </div>
            </div>
            <div class="p-3 rounded-lg border border-zinc-200 bg-zinc-50/70">
              <div class="text-zinc-500">订单/流水差额异常</div>
              <div class="text-base font-semibold mt-0.5 tabular-nums" :class="diag.paymentMismatchesCount > 0 ? 'text-amber-700' : 'text-emerald-700'">
                {{ diag.paymentMismatchesCount }} 笔
              </div>
            </div>
            <div class="p-3 rounded-lg border border-zinc-200 bg-zinc-50/70">
              <div class="text-zinc-500">已过期设备会话</div>
              <div class="text-base font-semibold mt-0.5 tabular-nums" :class="diag.expiredSessionsCount > 0 ? 'text-amber-700' : 'text-emerald-700'">
                {{ diag.expiredSessionsCount }} 条
              </div>
            </div>
            <div class="p-3 rounded-lg border border-zinc-200 bg-zinc-50/70">
              <div class="text-zinc-500">无单孤儿客户</div>
              <div class="text-base font-semibold mt-0.5 tabular-nums" :class="diag.orphanClientsCount > 0 ? 'text-amber-700' : 'text-emerald-700'">
                {{ diag.orphanClientsCount }} 位
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Audit Logs & Security Risk Events -->
    <div class="shadcn-card overflow-hidden">
      <div class="p-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-1 bg-zinc-100 p-1 rounded-lg w-fit">
          <button
            class="px-3 py-1 rounded-md text-xs font-medium transition-colors"
            :class="logTab === 'audit' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'"
            @click="switchLogTab('audit')"
          >
            超管操作审计 ({{ logs.length }})
          </button>
          <button
            class="px-3 py-1 rounded-md text-xs font-medium transition-colors"
            :class="logTab === 'security' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'"
            @click="switchLogTab('security')"
          >
            安全风控事件<template v-if="securityLoaded"> ({{ securityEvents.length }})</template>
          </button>
        </div>
        <div class="flex items-center gap-2">
          <div class="relative w-48 sm:w-56">
            <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model.trim="logQuery"
              type="text"
              placeholder="筛选动作、账号或 IP..."
              class="shadcn-input h-8 pl-8 text-xs w-full"
            />
          </div>
          <button class="shadcn-btn-outline h-8 px-2.5 text-xs" :disabled="loadingLogs" @click="loadActiveLogs">
            <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loadingLogs }" />
            <span>刷新</span>
          </button>
        </div>
      </div>

      <div v-if="logTab === 'audit'" class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">时间</th>
              <th class="py-3 px-4">动作</th>
              <th class="py-3 px-4">摘要</th>
              <th class="py-3 px-4">来源 IP</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100">
            <template v-if="loadingLogs && logs.length === 0">
              <tr v-for="i in 5" :key="i">
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-32" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-5 w-24" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-64" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-24" /></td>
              </tr>
            </template>
            <tr v-for="log in filteredAuditLogs" v-else :key="log.id" class="hover:bg-zinc-50/70 admin-fade-in">
              <td class="py-2.5 px-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap">{{ fmtTime(log.createdAt) }}</td>
              <td class="py-2.5 px-4">
                <span class="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-mono text-[11px]">{{ log.action }}</span>
              </td>
              <td class="py-2.5 px-4 text-zinc-800">{{ log.summary }}</td>
              <td class="py-2.5 px-4 font-mono text-xs text-zinc-500">{{ log.ip }}</td>
            </tr>
            <tr v-if="!loadingLogs && filteredAuditLogs.length === 0">
              <td colspan="4" class="py-10 text-center text-zinc-400">暂无匹配的审计日志</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">时间</th>
              <th class="py-3 px-4">事件类型</th>
              <th class="py-3 px-4">涉及账号</th>
              <th class="py-3 px-4">详情</th>
              <th class="py-3 px-4">IP / 归属地</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100">
            <template v-if="loadingLogs && securityEvents.length === 0">
              <tr v-for="i in 5" :key="i">
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-32" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-5 w-24" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-20" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-56" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-3.5 w-28" /></td>
              </tr>
            </template>
            <tr v-for="ev in filteredSecurityEvents" v-else :key="ev.id" class="hover:bg-zinc-50/70 admin-fade-in">
              <td class="py-2.5 px-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap">{{ fmtTime(ev.createdAt) }}</td>
              <td class="py-2.5 px-4">
                <span
                  class="px-2 py-0.5 rounded font-mono text-[11px]"
                  :class="
                    ev.eventType === 'ACCOUNT_LOCKED'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : ev.eventType === 'LOGIN_FAILED'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-zinc-100 text-zinc-700'
                  "
                >
                  {{ ev.eventType }}
                </span>
              </td>
              <td class="py-2.5 px-4 font-mono text-xs text-zinc-900">{{ ev.account }}</td>
              <td class="py-2.5 px-4 text-zinc-700">{{ ev.detail }}</td>
              <td class="py-2.5 px-4 text-xs text-zinc-500">
                <span class="font-mono">{{ ev.ip }}</span>
                <span v-if="ev.location" class="ml-1.5">{{ ev.location }}</span>
              </td>
            </tr>
            <tr v-if="!loadingLogs && filteredSecurityEvents.length === 0">
              <td colspan="5" class="py-10 text-center text-zinc-400">暂无匹配的安全风控事件</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import { CheckCircle2, Download, RefreshCw, Search, ShieldAlert, Snowflake, Wrench } from 'lucide-vue-next';
import adminHttp, { ADMIN_TOKEN_KEY } from '@/api/adminHttp';
import { useAdminAuthStore } from '@/stores/adminAuth';
import { useAdminThemeStore, type AdminThemeId } from '@/stores/adminTheme';
import { adminConfirm, adminToast } from '@/composables/useAdminDialog';
import { extractAdminApiError } from '@/utils/apiError';
import { adminAsset } from '@/utils/safeUrl';

const adminAuth = useAdminAuthStore();
const adminTheme = useAdminThemeStore();

async function pickAdminTheme(t: AdminThemeId) {
  await adminTheme.setTheme(t);
  adminToast(t === 'christmas' ? '已切换主题：🎄 圣诞限定' : t === 'dark' ? '已切换主题：🌙 曜石黑' : '已切换主题：☀️ 极简白');
}

const config = reactive({
  allowPublicRegister: false,
  registerInviteCode: '',
  maxUploadMbPerUser: 50,
  maxUploadFilesPerUser: 100,
  siteAnnouncement: '',
  maintenanceMode: false,
  maintenanceMessage: '系统正在例行升级维护中，请稍后再试',
  defaultTheme: 'light' as string,
  forceTheme: false,
});
const themeStats = reactive<Record<string, number>>({
  light: 0,
  dark: 0,
  mint: 0,
  oatmeal: 0,
  ocean: 0,
  lavender: 0,
  butter: 0,
  forest: 0,
  sakura: 0,
  starlight: 0,
  christmas: 0,
  cny: 0,
});
const THEME_STAT_LABELS: Array<[string, string]> = [
  ['light', '极简白'],
  ['dark', '曜石黑'],
  ['mint', '嫩绿'],
  ['oatmeal', '燕麦'],
  ['ocean', '晴蓝'],
  ['lavender', '芋紫'],
  ['butter', '黄油'],
  ['forest', '松林'],
  ['sakura', '春日樱吹雪'],
  ['starlight', '仲夏星河'],
  ['christmas', '圣诞'],
  ['cny', '春节'],
];
const themeDistributionSummary = computed(() => {
  const active = THEME_STAT_LABELS.filter(([k]) => (themeStats[k] || 0) > 0).map(([k, label]) => `${label} ${themeStats[k]}`);
  return active.length > 0 ? active.join(' · ') : '极简白 0';
});
const loadingConfig = ref(true);
const savingConfig = ref(false);
const configSavedMsg = ref('');
const savedConfigSnapshot = ref('');
const hasUnsavedConfig = computed(
  () => Boolean(savedConfigSnapshot.value) && JSON.stringify(config) !== savedConfigSnapshot.value
);

const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });
const savingPwd = ref(false);
const pwdMsg = ref('');
const pwdIsErr = ref(false);

const backingUp = ref(false);
const loadingDiag = ref(true);
const fixingDiag = ref(false);
const diag = ref<any>(null);

const logTab = ref<'audit' | 'security'>('audit');
const logQuery = ref('');
const logs = ref<any[]>([]);
const securityEvents = ref<any[]>([]);
const securityLoaded = ref(false);
const loadingLogs = ref(true);

const filteredAuditLogs = computed(() => {
  const kw = logQuery.value.toLowerCase();
  if (!kw) return logs.value;
  return logs.value.filter((l) => `${l.action} ${l.summary} ${l.ip}`.toLowerCase().includes(kw));
});
const filteredSecurityEvents = computed(() => {
  const kw = logQuery.value.toLowerCase();
  if (!kw) return securityEvents.value;
  return securityEvents.value.filter((e) =>
    `${e.eventType} ${e.account} ${e.detail} ${e.ip} ${e.location || ''}`.toLowerCase().includes(kw)
  );
});

const hasDiagIssues = computed(() => {
  if (!diag.value) return false;
  return (
    diag.value.orphanFilesCount > 0 ||
    diag.value.paymentMismatchesCount > 0 ||
    diag.value.expiredSessionsCount > 0 ||
    diag.value.orphanClientsCount > 0
  );
});

function fmtTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm:ss');
}

async function loadConfig() {
  loadingConfig.value = true;
  try {
    const { data } = await adminHttp.get('/config');
    if (data.config) Object.assign(config, data.config);
    if (data.themeStats) Object.assign(themeStats, data.themeStats);
    savedConfigSnapshot.value = JSON.stringify(config);
  } catch (err) {
    adminToast(extractAdminApiError(err, '加载系统配置失败'), 'error');
  } finally {
    loadingConfig.value = false;
  }
}

async function saveConfig() {
  savingConfig.value = true;
  configSavedMsg.value = '';
  try {
    const { data } = await adminHttp.put('/config', config);
    if (data.config) Object.assign(config, data.config);
    savedConfigSnapshot.value = JSON.stringify(config);
    configSavedMsg.value = '已保存并生效';
    adminToast('系统配置已保存');
    void loadAuditLogs();
  } catch (err) {
    adminToast(extractAdminApiError(err, '保存系统配置失败'), 'error');
  } finally {
    savingConfig.value = false;
  }
}

async function submitAdminPwd() {
  pwdMsg.value = '';
  pwdIsErr.value = false;
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    pwdIsErr.value = true;
    pwdMsg.value = '两次输入的新密码不一致';
    return;
  }
  savingPwd.value = true;
  try {
    await adminAuth.changePassword(pwdForm.oldPassword, pwdForm.newPassword);
    pwdMsg.value = '超管密码已更新，其他端会话已自动吊销';
    adminToast('超管密码已更新');
    pwdForm.oldPassword = '';
    pwdForm.newPassword = '';
    pwdForm.confirmPassword = '';
    loadAllLogs();
  } catch (err) {
    pwdIsErr.value = true;
    pwdMsg.value = extractAdminApiError(err, '修改密码失败');
  } finally {
    savingPwd.value = false;
  }
}

async function revokeOtherAdminSessions() {
  const ok = await adminConfirm({
    title: '吊销其他超管端会话',
    description: '将立即刷新服务端签名版本号，所有其他已登录的超管浏览器都会被强制退出登录（当前窗口保持在线）。',
    confirmText: '确认吊销',
    destructive: true,
  });
  if (!ok) return;
  try {
    const { data } = await adminHttp.post('/revoke-admin-sessions');
    if (data?.token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      adminAuth.token = data.token;
    }
    adminToast('已吊销所有其他超管端会话');
    loadAllLogs();
  } catch (err) {
    adminToast(extractAdminApiError(err, '吊销会话失败'), 'error');
  }
}

async function downloadGlobalBackup() {
  backingUp.value = true;
  try {
    const res = await adminHttp.get('/backup', { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qingji-backup-all-${dayjs().format('YYYYMMDD-HHmm')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    adminToast('全库 JSON 备份已下载');
    loadAllLogs();
  } catch (err) {
    adminToast(extractAdminApiError(err, '导出全库备份失败'), 'error');
  } finally {
    backingUp.value = false;
  }
}

async function runDiagnostics() {
  loadingDiag.value = true;
  try {
    const { data } = await adminHttp.get('/diagnostics');
    diag.value = data;
  } catch (err) {
    adminToast(extractAdminApiError(err, '数据一致性扫描失败'), 'error');
  } finally {
    loadingDiag.value = false;
  }
}

async function fixAllDiagnostics() {
  const ok = await adminConfirm({
    title: '执行数据一致性自动修复',
    description: '将自动清理孤儿图片、过期会话与无单孤儿客户，并补齐/重算订单与收款流水的差额。确定继续吗？',
    confirmText: '一键修复',
  });
  if (!ok) return;
  fixingDiag.value = true;
  try {
    await adminHttp.post('/diagnostics/fix', { target: 'all' });
    adminToast('数据体检修复完成');
    await Promise.all([runDiagnostics(), loadAllLogs()]);
  } catch (err) {
    adminToast(extractAdminApiError(err, '数据修复失败'), 'error');
  } finally {
    fixingDiag.value = false;
  }
}

async function loadAuditLogs() {
  loadingLogs.value = true;
  try {
    const { data } = await adminHttp.get('/audit-logs', { params: { limit: 100 } });
    logs.value = data.logs || [];
  } catch (err) {
    adminToast(extractAdminApiError(err, '加载审计日志失败'), 'error');
  } finally {
    loadingLogs.value = false;
  }
}

async function loadSecurityEvents() {
  loadingLogs.value = true;
  try {
    const { data } = await adminHttp.get('/security-events', { params: { limit: 100 } });
    securityEvents.value = data.events || [];
    securityLoaded.value = true;
  } catch (err) {
    adminToast(extractAdminApiError(err, '加载安全风控事件失败'), 'error');
  } finally {
    loadingLogs.value = false;
  }
}

function switchLogTab(tab: 'audit' | 'security') {
  logTab.value = tab;
  if (tab === 'security' && !securityLoaded.value) {
    void loadSecurityEvents();
  }
}

async function loadActiveLogs() {
  if (logTab.value === 'security') await loadSecurityEvents();
  else await loadAuditLogs();
}

async function loadAllLogs() {
  await loadAuditLogs();
  if (securityLoaded.value) await loadSecurityEvents();
}

onMounted(() => {
  loadConfig();
  runDiagnostics();
  loadAuditLogs();
});
</script>
