<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { display } from '../model'
import { same } from '../draft'
import ServerAvatar from './ServerAvatar.vue'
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
  if (busy.value || data.value.state === 'connecting') return 'text-info'
  if (data.value.state === 'connected') return 'text-success'
  if (data.value.state === 'reconnecting') return 'text-warning'
  if (['rejected', 'unreachable'].includes(data.value.state)) return 'text-error'
  return 'text-base-content/65'
})
const selected = computed(() =>
  props.item.routes.find((route) => same(route, data.value.current)),
)
const meta = computed(() =>
  view.value.active && selected.value
    ? selected.value.name + ' ' + view.value.latency
    : t('count', { n: props.item.routes.length }),
)
</script>
<template>
  <li class="list-row p-0">
    <button
      type="button"
      class="col-span-full flex w-full min-w-0 items-center gap-3 rounded-box px-3 py-3 text-left transition-colors duration-150 hover:bg-base-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-base-200 disabled:opacity-55"
      :disabled="!!m.busy"
      aria-haspopup="dialog"
      @click="emit('open')"
    >
      <ServerAvatar :name="item.name" :online="view.active" />
      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <strong
          class="truncate text-base font-bold leading-tight"
          :title="item.name"
          >{{ item.name }}</strong
        >
        <span class="min-w-0 truncate text-[13px] text-base-content/65">
          {{ t('account')
          }}<span class="ml-1 font-medium text-base-content/85">{{
            item.username || t('noAccount')
          }}</span>
        </span>
      </span>
      <span class="flex shrink-0 flex-col items-end gap-1.5 text-right">
        <span
          class="flex items-center gap-1.5 text-[13px] font-medium"
          :class="textTone"
        >
          <span class="status status-xs" :class="tone" aria-hidden="true"></span>
          <span>{{ label }}</span>
        </span>
        <span class="text-xs leading-none tabular-nums text-base-content/60">{{
          meta
        }}</span>
      </span>
    </button>
  </li>
</template>
