<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{
      maxHeight: '88vh',
      backgroundColor: ui.themeConfig.popupBg,
    }"
    @update:show="emit('update:show', $event)"
  >
    <div class="p-5 pb-safe-sheet flex flex-col max-h-[86vh]">
      <div class="sheet-grabber" />

      <!-- Header -->
      <div class="flex items-center justify-between gap-2 mb-3">
        <div class="min-w-0">
          <h3 class="text-[16.5px] font-semibold text-ink">微信快捷话术库</h3>
          <p class="text-[11.5px] text-ink-muted mt-0.5 truncate">
            {{
              order
                ? `已自动代入「${order.clientName} · ${order.serviceDate}」订单信息`
                : '支持变量自动替换，一键复制发微信省心不出错'
            }}
          </p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            v-if="!editing"
            type="button"
            class="px-2.5 h-8 rounded-full bg-brand-soft text-brand-deep text-[11.5px] font-semibold inline-flex items-center gap-1 pressable whitespace-nowrap"
            @click="startCreate"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>新增</span>
          </button>
          <button type="button" class="ios27-icon-btn" @click="emit('update:show', false)">
            <X class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Inline Editor Mode -->
      <div v-if="editing" class="flex-1 overflow-y-auto no-scrollbar space-y-3 py-1">
        <div>
          <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">话术标题 *</label>
          <input
            v-model.trim="editForm.title"
            type="text"
            maxlength="40"
            placeholder="如：锁档定金确认话术"
            class="w-full input-silk px-3.5 h-[42px]"
          />
        </div>

        <div>
          <label class="block text-[12px] text-ink-secondary mb-1.5 font-medium">场景分类</label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="cat in editCategories"
              :key="cat"
              type="button"
              class="px-3 h-7 rounded-full text-[12px] font-medium pressable"
              :class="editForm.category === cat ? 'bg-brand text-white' : 'bg-brand-soft text-ink-secondary'"
              @click="editForm.category = cat"
            >
              {{ cat }}
            </button>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-[12px] text-ink-secondary font-medium">话术内容 *</label>
            <span class="text-[10.5px] text-ink-muted">点下方胶囊插入动态变量</span>
          </div>
          <div class="flex flex-wrap gap-1.5 mb-2">
            <button
              v-for="v in variableChips"
              :key="v"
              type="button"
              class="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-brand-soft text-brand-deep pressable"
              @click="insertVar(v)"
            >
              + {{ v }}
            </button>
          </div>
          <textarea
            v-model="editForm.content"
            rows="6"
            maxlength="1000"
            placeholder="输入常用微信回复内容，可穿插 {{新娘姓名}}、{{服务日期}}、{{尾款}} 等变量..."
            class="w-full input-silk p-3.5 text-[13px] leading-relaxed"
          />
        </div>

        <div class="flex gap-2.5 pt-1">
          <button type="button" class="btn-unified btn-glass flex-1" @click="editing = false">
            取消
          </button>
          <button
            type="button"
            :disabled="saving"
            class="btn-unified btn-rose text-white flex-1 disabled:opacity-60"
            @click="saveEdit"
          >
            <Loader2 v-if="saving" class="w-4 h-4 animate-spin shrink-0" />
            <span>{{ saving ? '保存中...' : '保存话术' }}</span>
          </button>
        </div>
      </div>

      <!-- List Mode -->
      <template v-else>
        <!-- Category Filter Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 shrink-0">
          <button
            v-for="cat in SCRIPT_CATEGORIES"
            :key="cat"
            type="button"
            class="shrink-0 whitespace-nowrap px-3 h-7 rounded-full text-[12px] font-medium pressable transition-colors"
            :class="activeCategory === cat ? 'bg-brand text-white' : 'bg-brand-soft/80 text-ink-secondary'"
            @click="activeCategory = cat"
          >
            {{ cat }}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto no-scrollbar space-y-2.5 py-1">
          <div
            v-for="item in filteredScripts"
            :key="item.id"
            class="rounded-2xl p-3.5 border border-brand/12 space-y-2"
            :style="ui.themeConfig.recapInnerCardStyle"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[10px] font-semibold">
                  {{ item.category }}
                </span>
                <span class="text-[13.5px] font-semibold text-ink truncate">{{ item.title }}</span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  class="w-7 h-7 rounded-full bg-brand-soft/75 text-ink-secondary flex items-center justify-center pressable"
                  aria-label="编辑话术"
                  @click="startEdit(item)"
                >
                  <Pencil class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  class="w-7 h-7 rounded-full bg-status-danger-bg text-status-danger-text flex items-center justify-center pressable"
                  aria-label="删除话术"
                  @click="removeScript(item)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p class="text-[12px] text-ink-secondary leading-relaxed whitespace-pre-line break-words">
              {{ renderPreview(item.content) }}
            </p>

            <div class="flex justify-end pt-0.5">
              <button
                type="button"
                class="px-3.5 h-8 rounded-full btn-rose text-white text-[12px] font-semibold inline-flex items-center gap-1.5 pressable whitespace-nowrap"
                @click="copyOne(item)"
              >
                <Copy class="w-3.5 h-3.5 shrink-0" />
                <span>一键复制发微信</span>
              </button>
            </div>
          </div>
        </div>

        <div class="pt-2.5 flex items-center justify-between text-[11px] text-ink-muted shrink-0">
          <span>共 {{ scripts.length }} 条话术 · 云端多端同步</span>
          <button
            type="button"
            class="text-brand-deep font-medium pressable"
            @click="restoreDefaults"
          >
            恢复默认模板
          </button>
        </div>
      </template>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { showConfirmDialog, showToast } from 'vant';
import { Copy, Loader2, Pencil, Plus, Trash2, X } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import { hapticLight, hapticSuccess } from '@/utils/haptics';
import {
  DEFAULT_WECHAT_SCRIPTS,
  SCRIPT_CATEGORIES,
  mergeUserScripts,
  resolveWechatScript,
} from '@/utils/wechatScripts';
import type { Order, ScriptTemplate } from '@/types';

const props = defineProps<{
  show: boolean;
  order?: Partial<Order> | null;
  portalUrl?: string;
}>();

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
}>();

const auth = useAuthStore();
const ui = useUiStore();

const activeCategory = ref<string>('全部');
const scripts = ref<ScriptTemplate[]>(mergeUserScripts(auth.user?.scriptTemplates));
const editing = ref(false);
const saving = ref(false);
const editingId = ref<string | null>(null);

const editCategories = SCRIPT_CATEGORIES.filter((c) => c !== '全部');
const variableChips = [
  '{{新娘姓名}}',
  '{{服务日期}}',
  '{{开始时间}}',
  '{{妆型}}',
  '{{地点}}',
  '{{总额}}',
  '{{已付}}',
  '{{尾款}}',
  '{{追踪链接}}',
  '{{工作室}}',
];

const editForm = reactive({
  title: '',
  category: '询价',
  content: '',
});

watch(
  () => props.show,
  (open) => {
    if (open) {
      scripts.value = mergeUserScripts(auth.user?.scriptTemplates);
      editing.value = false;
    }
  }
);

const filteredScripts = computed(() => {
  if (activeCategory.value === '全部') return scripts.value;
  return scripts.value.filter((s) => s.category === activeCategory.value);
});

function renderPreview(raw: string): string {
  return resolveWechatScript(raw, {
    studioName: auth.user?.studioName,
    order: props.order,
    portalUrl: props.portalUrl,
  });
}

async function copyOne(item: ScriptTemplate) {
  hapticLight();
  const text = renderPreview(item.content);
  await copyToClipboard(text, `已复制「${item.title}」，可直接发微信 💬`);
  hapticSuccess();
}

function startCreate() {
  editingId.value = null;
  editForm.title = '';
  editForm.category = activeCategory.value === '全部' ? '询价' : activeCategory.value;
  editForm.content = '';
  editing.value = true;
}

function startEdit(item: ScriptTemplate) {
  editingId.value = item.id;
  editForm.title = item.title;
  editForm.category = item.category || '询价';
  editForm.content = item.content;
  editing.value = true;
}

function insertVar(token: string) {
  editForm.content = `${editForm.content}${token}`;
}

async function persistList(nextList: ScriptTemplate[], okMsg: string) {
  saving.value = true;
  try {
    await auth.updateProfile({ scriptTemplates: nextList });
    scripts.value = nextList;
    showToast(okMsg);
    return true;
  } catch (err: any) {
    showToast(err?.response?.data?.error || '保存话术失败，请重试');
    return false;
  } finally {
    saving.value = false;
  }
}

async function saveEdit() {
  if (!editForm.title.trim() || !editForm.content.trim()) {
    return showToast('请填写话术标题和内容');
  }
  const next = scripts.value.map((s) => ({ ...s }));
  if (editingId.value) {
    const idx = next.findIndex((s) => s.id === editingId.value);
    if (idx !== -1) {
      next[idx] = {
        ...next[idx],
        title: editForm.title.trim(),
        category: editForm.category,
        content: editForm.content.trim(),
      };
    }
  } else {
    next.unshift({
      id: `custom-${Date.now()}`,
      title: editForm.title.trim(),
      category: editForm.category,
      content: editForm.content.trim(),
    });
  }
  const ok = await persistList(next, '话术已同步至云端 ✨');
  if (ok) editing.value = false;
}

async function removeScript(item: ScriptTemplate) {
  try {
    await showConfirmDialog({
      title: '删除话术',
      message: `确定删除「${item.title}」吗？`,
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    const next = scripts.value.filter((s) => s.id !== item.id);
    await persistList(next, '已删除该话术');
  } catch {
    // cancelled
  }
}

async function restoreDefaults() {
  try {
    await showConfirmDialog({
      title: '恢复默认话术库',
      message: '将重置为 6 套精选婚礼跟妆常用话术模板，确认继续吗？',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    await persistList(
      DEFAULT_WECHAT_SCRIPTS.map((s) => ({ ...s })),
      '已恢复默认话术模板'
    );
  } catch {
    // cancelled
  }
}
</script>
