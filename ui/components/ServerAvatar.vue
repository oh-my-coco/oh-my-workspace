<script setup>
import { computed } from 'vue'
import { Server } from '@lucide/vue'
const props = defineProps({
  name: { type: String, default: '' },
  online: Boolean,
  size: { type: String, default: 'size-12' },
  glyph: { type: String, default: 'text-xl' },
})
const palettes = [
  'bg-primary/25 text-base-content',
  'bg-secondary/25 text-base-content',
  'bg-accent/25 text-base-content',
  'bg-info/25 text-base-content',
]
const initial = computed(() => Array.from(props.name.trim())[0] || '')
const palette = computed(() => {
  let seed = initial.value
    ? initial.value.codePointAt(0)
    : Array.from(props.name || ' ').reduce(
        (sum, ch) => sum + ch.codePointAt(0),
        0,
      )
  return palettes[Math.abs(seed) % palettes.length]
})
</script>
<template>
  <div class="indicator shrink-0">
    <span
      v-if="online"
      class="indicator-item status status-success status-md top-2 right-2 border-2 border-base-100"
      aria-hidden="true"
    ></span>
    <div class="avatar avatar-placeholder">
      <div class="rounded-full font-bold" :class="[size, palette]">
        <span v-if="initial" class="leading-none" :class="glyph">{{
          initial
        }}</span>
        <Server v-else class="size-6" />
      </div>
    </div>
  </div>
</template>
