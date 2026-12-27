<template>
  <Teleport to="body">
    <transition name="admin-modal">
      <div
        v-if="open"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        :aria-label="title || '弹窗'"
      >
        <div
          class="admin-modal-backdrop fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          @click="handleClose"
        />
        <div
          class="admin-modal-panel relative z-10 w-full bg-white border border-zinc-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          :class="maxWidthClass"
        >
          <div
            v-if="title || $slots.header"
            class="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 shrink-0"
          >
            <slot name="header">
              <div class="min-w-0">
                <h3 class="text-[15.5px] font-semibold text-zinc-950 leading-snug truncate">{{ title }}</h3>
                <p v-if="subtitle" class="text-xs text-zinc-500 mt-0.5 truncate">{{ subtitle }}</p>
              </div>
            </slot>
            <button
              type="button"
              class="w-7 h-7 rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 flex items-center justify-center transition-colors shrink-0 disabled:opacity-40"
              :disabled="busy"
              aria-label="关闭弹窗"
              @click="handleClose"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="overflow-y-auto flex-1" :class="bodyClass">
            <slot />
          </div>

          <div
            v-if="$slots.footer"
            class="px-6 py-3.5 border-t border-zinc-200 bg-zinc-50/70 flex items-center justify-end gap-2 shrink-0"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { X } from 'lucide-vue-next';
import { adminDialogState } from '@/composables/useAdminDialog';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    subtitle?: string;
    maxWidthClass?: string;
    bodyClass?: string;
    busy?: boolean;
  }>(),
  {
    title: '',
    subtitle: '',
    maxWidthClass: 'max-w-[460px]',
    bodyClass: 'p-6',
    busy: false,
  }
);

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
  (e: 'close'): void;
}>();

function handleClose() {
  if (props.busy) return;
  emit('update:open', false);
  emit('close');
}

function onKeydown(e: KeyboardEvent) {
  if (!props.open || props.busy) return;
  // Let higher-priority confirm dialog handle Escape first
  if (adminDialogState.open) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    handleClose();
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>
