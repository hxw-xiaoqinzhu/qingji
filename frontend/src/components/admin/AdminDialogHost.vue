<template>
  <!-- shadcn/ui AlertDialog -->
  <transition name="fade-dialog">
    <div
      v-if="adminDialogState.open"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
    >
      <div class="fixed inset-0 bg-black/45 backdrop-blur-[1px]" @click="resolveAdminConfirm(false)" />
      <div class="relative z-10 w-full max-w-[420px] bg-white border border-zinc-200 rounded-xl shadow-xl p-6">
        <div class="flex items-start gap-3">
          <div
            class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
            :class="adminDialogState.destructive ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-zinc-100 text-zinc-900 border border-zinc-200'"
          >
            <AlertTriangle v-if="adminDialogState.destructive" class="w-4 h-4" />
            <Info v-else class="w-4 h-4" />
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="text-[15px] font-semibold text-zinc-950 leading-snug">
              {{ adminDialogState.title }}
            </h3>
            <p class="text-[13px] text-zinc-600 mt-1.5 leading-relaxed">
              {{ adminDialogState.description }}
            </p>
          </div>
        </div>

        <div class="mt-6 flex items-center justify-end gap-2">
          <button type="button" class="shadcn-btn-outline h-9 px-4" @click="resolveAdminConfirm(false)">
            {{ adminDialogState.cancelText }}
          </button>
          <button
            type="button"
            :class="adminDialogState.destructive ? 'shadcn-btn-destructive h-9 px-4' : 'shadcn-btn-primary h-9 px-4'"
            @click="resolveAdminConfirm(true)"
          >
            {{ adminDialogState.confirmText }}
          </button>
        </div>
      </div>
    </div>
  </transition>

  <!-- shadcn/ui Sonner-style Toasts -->
  <div class="fixed bottom-5 right-5 z-[110] flex flex-col gap-2 pointer-events-none max-w-sm">
    <transition-group name="toast-slide">
      <div
        v-for="t in adminDialogState.toasts"
        :key="t.id"
        class="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-[13px] font-medium bg-white"
        :class="
          t.type === 'error'
            ? 'border-red-200 text-red-700'
            : t.type === 'info'
              ? 'border-zinc-200 text-zinc-800'
              : 'border-zinc-200 text-zinc-900'
        "
      >
        <CheckCircle2 v-if="t.type === 'success'" class="w-4 h-4 text-emerald-600 shrink-0" />
        <AlertCircle v-else-if="t.type === 'error'" class="w-4 h-4 text-red-600 shrink-0" />
        <Info v-else class="w-4 h-4 text-zinc-500 shrink-0" />
        <span>{{ t.message }}</span>
      </div>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-vue-next';
import { adminDialogState, resolveAdminConfirm } from '@/composables/useAdminDialog';

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && adminDialogState.open) {
    resolveAdminConfirm(false);
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<style scoped>
.fade-dialog-enter-active,
.fade-dialog-leave-active {
  transition: opacity 150ms ease;
}
.fade-dialog-enter-from,
.fade-dialog-leave-to {
  opacity: 0;
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 200ms ease;
}
.toast-slide-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.96);
}
.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
