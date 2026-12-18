<script setup>
import { computed, ref, watch } from 'vue'
import {
  KeyRound,
  Unplug,
  Plug,
  Route,
  Trash2,
  Pencil,
  Activity,
  WifiOff,
  Check,
  RotateCcw,
} from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import {
  Button,
  Input,
  Badge,
  Spinner,
  Field,
  FieldLabel,
  Dialog,
} from '@omw/ui'
import { same, address } from '../draft'
import { display } from '../model'
import { notify, reportResults } from '../feedback'
const props = defineProps({ item: Object, m: Object })
const emit = defineEmits(['edit', 'remove', 'close'])
const { t } = useI18n()
const password = ref('')
const m = props.m
watch(
  () => props.item.id,
  () => {
    password.value = ''
  },
)
const here = computed(() => props.item.id === m.id)
const data = computed(() =>
  here.value ? m.data : { state: 'offline', reports: [] },
)
const view = computed(() => display(data.value))
const busy = computed(
  () => here.value && ['connecting', 'autoLogin'].includes(m.busy),
)
const label = computed(() => (busy.value ? t(m.busy) : view.value.label))
const tone = computed(() => {
  if (busy.value || data.value.state === 'connecting')
    return 'status-info animate-pulse'
  if (data.value.state === 'connected') return 'status-success'
  if (data.value.state === 'reconnecting') return 'status-warning'
  if (['rejected', 'unreachable'].includes(data.value.state)) return 'status-error'
  return 'status-neutral'
})
const report = (r) => data.value.reports?.find((p) => same(p.route, r))
function result(r) {
  const p = report(r)
  return same(r, data.value.current)
    ? view.value.latency
    : p
      ? p.error
        ? t('unreachable')
        : display({ state: 'connected', ms: p.ms }).latency
      : t('unknown')
}
async function scan(r) {
  if (!m.active && !props.item.remember && !password.value)
    return notify(t('enter'), true)
  reportResults(
    m,
    await m.scan(
      { ...props.item, routes: r ? [r] : props.item.routes },
      password.value,
    ),
  )
}
async function action() {
  if (m.active) return m.disconnect()
  if (!props.item.username) return emit('edit')
  if (!props.item.remember && !password.value) return notify(t('enter'), true)
  if (
    await m.connect({ endpoint: props.item, password: password.value || null })
  )
    password.value = ''
}
</script>
<template>
  <Dialog
    :title="item.name"
    :description="t('details')"
    :close-label="t('close')"
    @close="emit('close')"
  >
    <div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span class="flex items-center gap-1 font-semibold">
          <span class="status status-sm" :class="tone" aria-hidden="true"></span>
          {{ label }}
        </span>
        <span v-if="view.active" class="tabular-nums text-base-content/70">
          {{ view.latency }}
        </span>
        <span
          v-if="item.remember"
          class="ml-auto flex items-center gap-1 text-xs text-base-content/70"
        >
          <KeyRound class="size-4" />{{ t('authorized') }}
        </span>
      </div>
      <div class="flex items-baseline gap-3 pt-3 text-sm">
        <span class="shrink-0 font-semibold">{{ t('account') }}</span>
        <span class="min-w-0 select-text break-all text-base-content/80">
          {{ item.username || t('noAccount') }}
        </span>
      </div>

      <div
        class="mt-3 flex items-center justify-between gap-2 border-t border-base-300 pt-3"
      >
        <div class="flex min-w-0 items-center gap-2 text-sm font-bold">
          <Route class="size-4" />{{ t('routes')
          }}<span class="truncate text-xs font-normal text-base-content/60">
            {{ t(data.manual ? 'manual' : 'priority') }}
          </span>
        </div>
        <Button
          v-if="data.manual"
          :disabled="!!m.busy"
          size="sm"
          variant="ghost"
          class="h-11"
          @click="m.change(null)"
        >
          <RotateCcw class="size-4" />{{ t('restore') }}
        </Button>
        <Button
          v-else-if="item.username"
          :disabled="!!m.busy"
          size="sm"
          variant="ghost"
          class="h-11"
          @click="scan()"
        >
          {{ t('all') }}
        </Button>
      </div>
      <div class="mt-2 flex flex-col gap-2">
        <div
          v-for="r in item.routes"
          :key="address(r)"
          class="flex min-w-0 items-center gap-1 rounded-field border border-base-content/10 bg-base-300/30 p-2"
        >
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div class="flex min-w-0 items-center gap-1 text-sm">
              <span class="truncate font-medium" :title="r.name">{{ r.name }}</span>
              <Badge v-if="same(r, data.current)" tone="primary">
                <Check class="size-3" />{{ t('current') }}
              </Badge>
            </div>
            <span
              class="select-text truncate text-xs text-base-content/60"
              :title="address(r)"
            >
              {{ address(r) }}
            </span>
          </div>
          <span
            class="flex shrink-0 items-center gap-1 text-xs tabular-nums text-base-content/75"
          >
            <WifiOff
              v-if="report(r)?.error && !same(r, data.current)"
              class="size-4 text-error"
            />{{ result(r) }}
          </span>
          <Button
            v-if="item.username"
            variant="ghost"
            size="icon"
            class="size-11 shrink-0"
            :disabled="!!m.busy"
            :aria-label="t('check') + ' ' + r.name"
            :title="t('check')"
            @click="scan(r)"
          >
            <Activity class="size-4" />
          </Button>
          <Button
            v-if="view.active && !same(r, data.current)"
            size="sm"
            variant="secondary"
            class="h-11 shrink-0"
            :disabled="!!m.busy"
            @click="m.change(r)"
          >
            {{ t('switchTo') }}
          </Button>
        </div>
      </div>

      <form
        class="mt-3 flex flex-col gap-3 border-t border-base-300 pt-3"
        autocomplete="off"
        @submit.prevent="action"
      >
        <Field v-if="!view.active && item.username">
          <FieldLabel for="loginPass">{{ t('password') }}</FieldLabel>
          <Input
            id="loginPass"
            v-model="password"
            type="password"
            :disabled="!!m.busy"
            :placeholder="item.remember ? t('keychain') : t('enter')"
            autocomplete="off"
          />
        </Field>
        <div class="flex items-center gap-2">
          <Button
            type="submit"
            :disabled="!!m.busy"
            :variant="view.active ? 'secondary' : 'default'"
            class="h-11 min-w-0 flex-1"
          >
            <Spinner v-if="m.busy" />
            <Unplug v-else-if="view.active" class="size-4" />
            <Plug v-else class="size-4" />
            <span class="truncate">
              {{
                m.busy
                  ? t(m.busy)
                  : item.username
                    ? view.action
                    : t('accountNeeded')
              }}
            </span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="size-11 shrink-0"
            :title="t('edit')"
            :aria-label="t('edit')"
            :disabled="!!m.busy"
            @click="emit('edit', item)"
          >
            <Pencil class="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="size-11 shrink-0"
            :title="t('remove')"
            :aria-label="t('remove')"
            :disabled="!!m.busy || m.active"
            @click="emit('remove')"
          >
            <Trash2 class="size-4" />
          </Button>
        </div>
      </form>
    </div>
  </Dialog>
</template>
