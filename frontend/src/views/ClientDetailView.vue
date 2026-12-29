<template>
  <div class="h-full flex flex-col silk-mesh-bg overflow-hidden">
    <!-- Adaptive Top Header -->
    <header class="nav-adaptive px-4 pb-3 flex items-center justify-between" :style="headerStyle">
      <button type="button" class="ios27-icon-btn" aria-label="返回" @click="router.back()">
        <ChevronLeft class="w-[17px] h-[17px]" />
      </button>
      <h1 class="text-[17px] font-semibold text-ink">新娘客户档案</h1>
      <button
        v-if="client"
        type="button"
        class="ios27-icon-btn"
        aria-label="编辑档案"
        @click="openEdit"
      >
        <Pencil class="w-[16px] h-[16px]" />
      </button>
      <div v-else class="w-[34px]" />
    </header>

    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-8" @scroll.passive="onPaneScroll">
      <div v-if="loading" class="space-y-4">
        <div class="card-soft p-5 space-y-3">
          <div class="flex items-center gap-3">
            <div class="skeleton-box w-14 h-14 rounded-full shrink-0" />
            <div class="space-y-2 flex-1">
              <div class="skeleton-box h-5 w-28 rounded-lg" />
              <div class="skeleton-box h-3.5 w-44 rounded-full" />
            </div>
          </div>
          <div class="skeleton-box h-16 w-full rounded-2xl" />
        </div>
        <div class="card-soft p-5 space-y-2.5">
          <div class="skeleton-box h-4 w-24 rounded-lg" />
          <div class="skeleton-box h-20 w-full rounded-2xl" />
          <div class="skeleton-box h-20 w-full rounded-2xl" />
        </div>
      </div>

      <div v-else-if="client" class="space-y-4">
        <!-- Client Identity & Skin/Hair/Allergy Profile Card -->
        <section class="card-soft p-5 relative overflow-hidden stagger-item">
          <template v-if="ui.isChristmas">
            <img
              src="/themes/christmas/night-vanity-hero.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-38"
            />
            <div
              class="pointer-events-none absolute inset-0"
              style="background: linear-gradient(96deg, rgba(23,28,40,0.96) 0%, rgba(23,28,40,0.84) 58%, rgba(23,28,40,0.32) 100%);"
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
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
            />
          </template>
          <template v-else-if="ui.isCny">
            <img
              src="/themes/cny/card-profile.jpg"
              alt=""
              class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-90"
            />
          </template>
          <div class="relative z-10">
            <div class="flex items-center gap-3.5">
              <div
                class="w-14 h-14 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center text-[22px] font-semibold shrink-0 border-2 shadow-sm"
                :class="ui.isDarkSurface ? 'border-brand-deep/40' : 'border-white'"
              >
                {{ client.name.slice(0, 1) }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <h2 class="text-[20px] font-semibold text-ink truncate">{{ client.name }}</h2>
                  <span v-if="client.source" class="px-2 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[11px] font-medium shrink-0">
                    {{ client.source }}
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[12px] text-ink-secondary tabular-nums">
                  <a v-if="safeTelHref(client.phone)" :href="safeTelHref(client.phone)" class="inline-flex items-center gap-1 text-brand-deep">
                    <Phone class="w-3.5 h-3.5" />
                    <span>{{ client.phone }}</span>
                  </a>
                  <button
                    v-if="client.wechat"
                    type="button"
                    class="inline-flex items-center gap-1 text-ink-secondary active:opacity-70"
                    @click="copyWechat"
                  >
                    <Copy class="w-3.5 h-3.5 text-brand" />
                    <span>微信 {{ client.wechat }}</span>
                  </button>
                  <span v-if="!client.phone && !client.wechat" class="text-ink-muted">暂未登记联系方式</span>
                </div>
              </div>
            </div>

            <!-- 3-KPI Spending Summary -->
            <div class="grid grid-cols-3 gap-2 mt-4 py-3 px-2 rounded-2xl bg-brand-soft/65 text-center tabular-nums">
              <div>
                <div class="text-[11px] text-ink-muted">累计行程</div>
                <div class="text-[16px] font-semibold text-ink mt-0.5">{{ client.orderCount || 0 }} 单</div>
              </div>
              <div>
                <div class="text-[11px] text-ink-muted">累计消费</div>
                <div class="text-[16px] font-semibold text-ink mt-0.5">{{ ui.formatMoney(client.totalSpent || 0) }}</div>
              </div>
              <div>
                <div class="text-[11px] text-ink-muted">待收尾款</div>
                <div
                  class="text-[16px] font-semibold mt-0.5"
                  :class="(client.pendingBalance || 0) > 0 ? 'text-status-danger-text' : 'text-brand-deep'"
                >
                  {{ (client.pendingBalance || 0) > 0 ? ui.formatMoney(client.pendingBalance || 0) : '已结清' }}
                </div>
              </div>
            </div>

            <!-- Beauty Notes -->
            <div class="mt-4 pt-3.5 border-t border-brand/10 space-y-2 text-[13px]">
              <div class="grid grid-cols-2 gap-2.5">
                <div class="rounded-2xl bg-canvas px-3 py-2.5">
                  <div class="text-[11px] text-ink-muted">肤质特征</div>
                  <div class="font-medium text-ink mt-0.5">{{ client.skinType || '未记录' }}</div>
                </div>
                <div class="rounded-2xl bg-canvas px-3 py-2.5">
                  <div class="text-[11px] text-ink-muted">发质 / 发量</div>
                  <div class="font-medium text-ink mt-0.5">{{ client.hairNote || '未记录' }}</div>
                </div>
              </div>
              <div
                v-if="client.allergyNote"
                class="rounded-2xl bg-status-danger-bg px-3.5 py-2.5 text-[12.5px] text-status-danger-text leading-relaxed"
              >
                <span class="font-semibold">过敏 / 妆造禁忌：</span>{{ client.allergyNote }}
              </div>
            </div>
          </div>
        </section>

        <!-- Trial & Bridal Makeup Reference Gallery -->
        <section class="card-soft p-5 stagger-item" style="--stagger: 1">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-[15px] font-semibold text-ink">试妆 & 造型灵感图库</h3>
              <p class="text-[11px] text-ink-muted mt-0.5">自动汇总她在所有试妆与婚礼订单中上传的参考图</p>
            </div>
            <span class="text-[12px] text-brand-deep font-semibold tabular-nums">
              {{ client.gallery?.length || 0 }} 张
            </span>
          </div>

          <div v-if="client.gallery && client.gallery.length > 0" class="grid grid-cols-3 gap-2">
            <button
              v-for="(img, idx) in client.gallery"
              :key="`${img.orderId}-${idx}`"
              type="button"
              class="relative aspect-square rounded-2xl overflow-hidden bg-brand-soft pressable"
              @click="previewGallery(idx)"
            >
              <img :src="img.url" alt="造型参考图" class="w-full h-full object-cover" />
              <span class="absolute bottom-1 left-1 right-1 px-1.5 py-0.5 rounded-lg bg-black/45 text-white text-[9.5px] truncate text-center">
                {{ img.serviceDate.slice(5) }}
              </span>
            </button>
          </div>
          <CuteEmptyState
            v-else
            variant="clients"
            title="还没有上传造型参考图"
            description="在她的试妆或婚礼订单里添加参考图后，这里会自动沉淀成专属画廊"
            compact
          />
        </section>

        <!-- Full Order Timeline (Trial -> Engagement -> Wedding) -->
        <section class="card-soft p-5 stagger-item" style="--stagger: 2">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[15px] font-semibold text-ink">历史服务时间线</h3>
            <span class="text-[11.5px] text-ink-muted">点击查看完整行程</span>
          </div>

          <div v-if="client.orders && client.orders.length > 0" class="space-y-2.5">
            <button
              v-for="ord in client.orders"
              :key="ord.id"
              type="button"
              class="w-full text-left rounded-2xl bg-canvas/90 p-3.5 flex items-center justify-between gap-3 pressable"
              @click="router.push(`/orders/${ord.id}`)"
            >
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="text-[14px] font-semibold text-ink truncate">{{ ord.serviceType || ord.title }}</span>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 whitespace-nowrap"
                    :class="[statusMeta(ord.status, ord.balanceDue).bgClass, statusMeta(ord.status, ord.balanceDue).textClass]"
                  >
                    {{ statusMeta(ord.status, ord.balanceDue).label }}
                  </span>
                </div>
                <div class="text-[12px] text-ink-muted mt-1 tabular-nums truncate">
                  {{ ord.serviceDate }} · {{ ord.startTime }}-{{ ord.endTime }}{{ ord.location ? ` · ${ord.location}` : '' }}
                </div>
              </div>
              <div class="text-right shrink-0 tabular-nums">
                <div class="text-[14px] font-semibold text-ink">{{ ui.formatMoney(ord.totalAmount) }}</div>
                <div v-if="ord.balanceDue > 0" class="text-[11px] text-status-danger-text mt-0.5">
                  待收 {{ ui.formatMoney(ord.balanceDue) }}
                </div>
                <div v-else class="text-[11px] text-brand-deep mt-0.5">已结清</div>
              </div>
            </button>
          </div>
          <CuteEmptyState v-else variant="orders" title="暂无历史行程" compact />
        </section>
      </div>
    </div>

    <!-- Bottom Quick Action: Create Repeat/Wedding Order for This Bride -->
    <div v-if="client" class="dock-glass-bar px-4 pt-2.5">
      <button type="button" class="btn-unified btn-rose w-full text-white" @click="createRepeatOrder">
        为 {{ client.name }} 新建复购 / 正日行程
      </button>
    </div>

    <!-- Edit Client Sheet -->
    <van-popup
      v-model:show="showEdit"
      position="bottom"
      teleport="body"
      round
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet space-y-3.5">
        <div class="sheet-grabber" />
        <div class="sheet-header !mb-0.5">
          <div class="min-w-0">
            <h3 class="sheet-title">编辑客户档案</h3>
            <p class="sheet-subtitle">记录新娘肤质、发质与妆造偏好，复购服务更贴心</p>
          </div>
          <button type="button" class="icon-btn-white shrink-0" @click="showEdit = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <div class="sheet-card p-4 space-y-3">
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">姓名</label>
              <input v-model.trim="editForm.name" type="text" class="w-full input-silk px-3 h-[40px]" />
            </div>
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">客源渠道</label>
              <input v-model.trim="editForm.source" type="text" placeholder="小红书/转介绍" class="w-full input-silk px-3 h-[40px]" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">手机号</label>
              <input v-model.trim="editForm.phone" type="tel" class="w-full input-silk px-3 h-[40px]" />
            </div>
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">微信号</label>
              <input v-model.trim="editForm.wechat" type="text" class="w-full input-silk px-3 h-[40px]" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">肤质特征</label>
              <input v-model.trim="editForm.skinType" type="text" placeholder="干敏肌/混油" class="w-full input-silk px-3 h-[40px]" />
            </div>
            <div>
              <label class="block text-[11.5px] text-ink-secondary mb-1">发质 / 发量</label>
              <input v-model.trim="editForm.hairNote" type="text" placeholder="细软塌/长发" class="w-full input-silk px-3 h-[40px]" />
            </div>
          </div>
          <div>
            <label class="block text-[11.5px] text-ink-secondary mb-1">过敏史 / 妆造禁忌</label>
            <textarea v-model.trim="editForm.allergyNote" rows="2" class="w-full input-silk p-3" />
          </div>
        </div>
        <button type="button" class="btn-unified btn-rose w-full text-white" :disabled="saving" @click="saveEdit">
          {{ saving ? '保存中...' : '保存档案' }}
        </button>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showImagePreview, showToast } from 'vant';
import { ChevronLeft, Copy, Pencil, Phone, X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useDataSyncStore } from '@/stores/dataSync';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { copyToClipboard } from '@/utils/clipboard';
import { safeTelHref } from '@/utils/safeUrl';
import { statusMeta } from '@/utils/format';
import CuteEmptyState from '@/components/CuteEmptyState.vue';
import type { ClientItem } from '@/types';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const dataSync = useDataSyncStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

const client = ref<ClientItem | null>(null);
const loading = ref(true);
const showEdit = ref(false);
const saving = ref(false);
let clientReqSeq = 0;

const editForm = reactive({
  name: '',
  phone: '',
  wechat: '',
  source: '',
  skinType: '',
  hairNote: '',
  allergyNote: '',
});

async function loadClient() {
  const seq = ++clientReqSeq;
  loading.value = true;
  try {
    const { data } = await http.get(`/clients/${route.params.id}/history`);
    if (seq !== clientReqSeq) return;
    client.value = data.client;
  } catch {
    if (seq === clientReqSeq) showToast('加载客户档案失败');
  } finally {
    if (seq === clientReqSeq) loading.value = false;
  }
}

onMounted(loadClient);
watch(
  () => route.params.id,
  (nextId, prevId) => {
    if (nextId && nextId !== prevId) {
      void loadClient();
    }
  }
);

function openEdit() {
  if (!client.value) return;
  editForm.name = client.value.name || '';
  editForm.phone = client.value.phone || '';
  editForm.wechat = client.value.wechat || '';
  editForm.source = client.value.source || '';
  editForm.skinType = client.value.skinType || '';
  editForm.hairNote = client.value.hairNote || '';
  editForm.allergyNote = client.value.allergyNote || '';
  showEdit.value = true;
}

async function saveEdit() {
  if (!client.value || !editForm.name.trim()) return showToast('请输入客户姓名');
  saving.value = true;
  try {
    await http.put(`/clients/${client.value.id}`, {
      name: editForm.name.trim(),
      phone: editForm.phone.trim() || null,
      wechat: editForm.wechat.trim() || null,
      source: editForm.source.trim() || null,
      skinType: editForm.skinType.trim() || null,
      hairNote: editForm.hairNote.trim() || null,
      allergyNote: editForm.allergyNote.trim() || null,
    });
    showEdit.value = false;
    dataSync.bump('clients');
    showToast('档案已更新');
    await loadClient();
  } catch {
    showToast('保存失败');
  } finally {
    saving.value = false;
  }
}

function previewGallery(startPosition: number) {
  if (!client.value?.gallery?.length) return;
  showImagePreview({
    images: client.value.gallery.map((g) => g.url),
    startPosition,
  });
}

async function copyWechat() {
  if (!client.value?.wechat) return;
  await copyToClipboard(client.value.wechat, '已复制微信号');
}

function createRepeatOrder() {
  if (!client.value) return;
  router.push({
    path: '/orders/new',
    query: {
      clientName: client.value.name,
      clientPhone: client.value.phone || '',
      skinType: client.value.skinType || '',
      allergyNote: client.value.allergyNote || '',
    },
  });
}
</script>
