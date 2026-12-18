<script setup>
import { computed } from 'vue'
import { ChevronRight } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { display } from '../model'
import { same } from '../draft'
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
const textTone = computed(() => {
  if (['rejected', 'unreachable'].includes(data.value.state)) return 'text-error'
  if (data.value.state === 'reconnecting') return 'text-warning'
  return 'text-base-content/80'
})
const selected = computed(() =>
  props.item.routes.find((route) => same(route, data.value.current)),
)
</script>
<template>
  <li class="list-row p-0">
    <button
      type="button"
      class="col-span-full flex w-full min-w-0 flex-col gap-1.5 rounded-box px-3 py-3 text-left transition-colors duration-150 hover:bg-base-300/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-base-300/70 disabled:opacity-55"
      :disabled="!!m.busy"
      aria-haspopup="dialog"
      @click="emit('open')"
    >
      <span class="flex min-w-0 items-center justify-between gap-3">
        <strong
          class="min-w-0 flex-1 truncate text-base font-bold leading-tight"
          :title="item.name"
          >{{ item.name }}</strong
        >
        <span
          class="flex shrink-0 items-center gap-1.5 text-xs font-medium"
          :class="textTone"
        >
          <span class="status status-sm" :class="tone" aria-hidden="true"></span>
          <span>{{ label }}</span>
          <span
            v-if="view.active"
            class="font-mono text-[11px] font-normal tabular-nums text-base-content/55"
            >{{ view.latency }}</span
          >
          <ChevronRight class="size-4 text-base-content/40" />
        </span>
      </span>
      <span class="flex min-w-0 items-center justify-between gap-3 text-xs">
        <span class="min-w-0 truncate text-base-content/65">
          {{ t('account')
          }}<span class="ml-1 font-medium text-base-content/85">{{
            item.username || t('noAccount')
          }}</span>
        </span>
        <span class="max-w-[50%] shrink-0 truncate text-base-content/65">{{
          selected ? selected.name : t('count', { n: item.routes.length })
        }}</span>
      </span>
    </button>
  </li>
</template>
