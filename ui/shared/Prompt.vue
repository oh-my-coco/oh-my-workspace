<script setup>
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from './ui/alert-dialog'
defineProps({ title: String, detail: String, action: String, cancel: String })
const emit = defineEmits(['close', 'confirm'])
</script>
<template>
  <AlertDialog :open="true" @update:open="(open) => !open && emit('close')">
    <AlertDialogContent class="max-w-[min(22rem,calc(100%-2rem))] gap-3 p-5">
      <AlertDialogTitle class="break-words">{{ title }}</AlertDialogTitle>
      <AlertDialogDescription
        class="max-h-[45vh] overflow-auto whitespace-pre-line break-words"
        >{{ detail }}</AlertDialogDescription
      >
      <div class="flex justify-end gap-2 pt-1">
        <AlertDialogCancel v-if="cancel" class="h-11">{{
          cancel
        }}</AlertDialogCancel>
        <AlertDialogAction class="h-11" @click="emit('confirm')">{{
          action || $t('ok')
        }}</AlertDialogAction>
      </div>
    </AlertDialogContent></AlertDialog
  >
</template>
