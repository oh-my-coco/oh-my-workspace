<script setup>
import Dialog from './Dialog.vue'
import Button from './Button.vue'
defineProps({
  title: String,
  detail: String,
  action: String,
  cancel: String,
  destructive: Boolean,
})
const emit = defineEmits(['close', 'confirm'])
</script>
<template>
  <Dialog
    :title="title"
    :description="detail"
    role="alertdialog"
    :dismissible="false"
    align="center"
    @close="emit('close')"
  >
    <div
      class="max-h-[50vh] overflow-auto whitespace-pre-line break-words px-5 pb-2 text-center text-sm leading-relaxed text-base-content/75"
    >
      {{ detail }}
    </div>
    <div class="modal-action m-0 flex gap-2 p-4 pt-2">
      <Button
        v-if="cancel"
        variant="soft"
        class="h-11 flex-1"
        @click="emit('close')"
      >
        {{ cancel }}
      </Button>
      <Button
        :variant="destructive ? 'error' : 'primary'"
        class="h-11 flex-1"
        @click="emit('confirm')"
      >
        {{ action }}
      </Button>
    </div>
  </Dialog>
</template>
