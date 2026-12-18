<script setup>
import { computed } from 'vue'
import { Server, ChevronRight } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { display } from '../model'
const props = defineProps({ item: Object, m: Object })
const emit = defineEmits(['open'])
const { t } = useI18n()
const here = computed(() => props.item.id === props.m.id)
const data = computed(() => (here.value ? props.m.data : { state: 'offline' }))
const view = computed(() => display(data.value))
const busy = computed(
  () => here.value && ['connecting', 'autoLogin'].includes(props.m.busy),
)
const label = computed(() => (busy.value ? t(props.m.busy) : view.value.label))
const tone = computed(() => {
  if (busy.value || data.value.state === 'connecting')
    return 'status-info animate-pulse'
  if (data.value.state === 'connected') return 'status-success'
  if (data.value.state === 'reconnecting') return 'status-warning'
  if (['rejected', 'unreachable'].includes(data.value.state)) return 'status-error'
  return 'status-neutral'
})
</script>
<template>
  <section class="min-w-0">
    <button
      type="button"
      class="flex w-full min-w-0 items-center gap-3 rounded-box border border-base-content/20 bg-base-200 p-3 text-left transition-colors hover:bg-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      :disabled="!!m.busy"
      aria-haspopup="dialog"
      @click="emit('open')"
    >
      <span
        class="grid size-10 shrink-0 place-items-center rounded-field bg-base-300 text-base-content"
      >
        <Server class="size-5" />
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <strong class="truncate text-base font-bold leading-tight" :title="item.name">
          {{ item.name }}
        </strong>
        <span class="flex min-w-0 items-center justify-between gap-2 text-xs">
          <span class="min-w-0 truncate text-base-content/65">
            {{ t('account') }} · {{ item.username || t('noAccount') }}
          </span>
          <span class="flex shrink-0 items-center gap-1 text-base-content/80">
            <span class="status status-sm" :class="tone" aria-hidden="true"></span>
            {{ label }}
            <template v-if="view.active"> · {{ view.latency }}</template>
          </span>
        </span>
      </span>
      <ChevronRight class="size-4 shrink-0 text-base-content/50" />
    </button>
  </section>
</template>
