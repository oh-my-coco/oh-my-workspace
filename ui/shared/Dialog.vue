<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { X } from '@lucide/vue'
import Button from './Button.vue'
const props = defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  closeLabel: { type: String, default: '关闭' },
  dismissible: { type: Boolean, default: true },
  role: { type: String, default: 'dialog' },
  locked: Boolean,
})
const emit = defineEmits(['close'])
const el = ref(null)
const box = ref(null)
function requestClose() {
  if (!props.locked) emit('close')
}
function cancel(event) {
  event.preventDefault()
  requestClose()
}
function backdrop(event) {
  if (event.target === el.value) requestClose()
}
onMounted(() => {
  const dialog = el.value
  if (!dialog) return
  if (typeof dialog.showModal === 'function') {
    dialog.showModal()
    box.value?.focus({ preventScroll: true })
  } else dialog.setAttribute('open', '')
})
onBeforeUnmount(() => {
  const dialog = el.value
  if (dialog?.open && typeof dialog.close === 'function') dialog.close()
})
</script>
<template>
  <dialog
    ref="el"
    class="modal"
    :role="role"
    :aria-label="title"
    @cancel="cancel"
    @click="backdrop"
  >
    <div
      ref="box"
      tabindex="-1"
      class="modal-box flex max-h-[90vh] w-[calc(100%-2rem)] max-w-sm flex-col overflow-hidden p-0 shadow-2xl outline-hidden"
    >
      <header class="flex items-start justify-between gap-2 px-4 pb-2 pt-4">
        <div class="min-w-0">
          <h2 class="break-words text-lg font-bold leading-snug">{{ title }}</h2>
          <p v-if="description" class="sr-only">{{ description }}</p>
        </div>
        <Button
          v-if="dismissible"
          variant="ghost"
          size="icon"
          class="-mr-1 -mt-1 size-11 shrink-0 text-base-content/80"
          :aria-label="closeLabel"
          :title="closeLabel"
          :disabled="locked"
          @click="requestClose"
        >
          <X class="size-4" />
        </Button>
      </header>
      <slot />
    </div>
  </dialog>
</template>
