<template>
  <Teleport to="body">
    <Transition name="fade-up">
      <div
        v-if="show && imageUrl"
        class="fixed inset-0 z-[3200] bg-black/88 backdrop-blur-md flex flex-col items-center justify-between px-4 py-6"
        style="padding-top: max(20px, env(safe-area-inset-top)); padding-bottom: max(22px, env(safe-area-inset-bottom));"
        @click.self="emit('update:show', false)"
      >
        <!-- Top Guidance Bar -->
        <div class="w-full max-w-[420px] flex items-center justify-between gap-3 shrink-0">
          <div class="px-3.5 py-1.5 rounded-full bg-white/14 border border-white/20 text-white text-[12px] font-medium">
            长按下方高清原图 · 保存至相册或转发微信
          </div>
          <button
            type="button"
            class="w-9 h-9 rounded-full bg-white/16 border border-white/24 text-white flex items-center justify-center shrink-0 pressable"
            aria-label="关闭大图预览"
            @click="emit('update:show', false)"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Centered Native Long-Press Saveable HD Image -->
        <div class="flex-1 w-full max-w-[420px] flex items-center justify-center overflow-y-auto no-scrollbar py-4">
          <img
            :src="imageUrl"
            :alt="title || '高清图片'"
            class="saveable-poster-img w-full max-w-[360px] max-h-full object-contain rounded-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          />
        </div>

        <!-- Bottom Quick Close -->
        <div class="w-full max-w-[360px] text-center space-y-2 shrink-0">
          <p class="text-[11.5px] text-white/75 leading-relaxed">
            iPhone / 微信内置浏览器请直接<strong class="text-white">长按上方图片</strong>选择「存储图像 / 保存到相册」
          </p>
          <button
            type="button"
            class="w-full h-10 rounded-full bg-white/15 border border-white/22 text-white text-[13px] font-medium pressable"
            @click="emit('update:show', false)"
          >
            完成并返回
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { X } from 'lucide-vue-next';

defineProps<{
  show: boolean;
  imageUrl: string;
  title?: string;
}>();

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
}>();
</script>
