<script setup>
import { ref, watch, nextTick } from 'vue'
import { AlertCircle, Check } from '@lucide/vue'
import { notice, dismiss } from './toast.js'
const el = ref(null)
function clearPopover() {
  const node = el.value
  if (node?.hidePopover && node.matches(':popover-open')) node.hidePopover()
}
watch(notice, async (value) => {
  await nextTick()
  const node = el.value
  if (!node?.showPopover) return
  try {
    clearPopover()
    if (value) node.showPopover()
  } catch {
    // Fall back to the normal fixed toast when the popover API is unavailable.
  }
})
</script>
<template>
  <div
    ref="el"
    popover="manual"
    class="toast toast-top toast-center pointer-events-none z-50 border-0 bg-transparent p-0"
  >
    <div
      v-if="notice"
      :key="notice.key"
      :role="notice.failed ? 'alert' : 'status'"
      class="alert alert-soft pointer-events-auto cursor-pointer items-start py-3 text-sm shadow-lg"
      :class="notice.failed ? 'alert-error' : 'alert-success'"
      @click="dismiss(notice.key)"
    >
      <AlertCircle v-if="notice.failed" class="size-4 shrink-0" />
      <Check v-else class="size-4 shrink-0" />
      <span class="min-w-0 break-words">{{ notice.message }}</span>
    </div>
  </div>
</template>
