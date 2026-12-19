<script setup>
import { computed, ref, watch } from 'vue'
import {
  Unplug,
  Plug,
  Trash2,
  Pencil,
  Activity,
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
import ServerAvatar from './ServerAvatar.vue'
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
  if (same(r, data.value.current))
    return data.value.state === 'connected' ? view.value.latency : ''
  const p = report(r)
  return p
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
    sheet
    align="center"
    :title="t('details')"
    :close-label="t('close')"
    @close="emit('close')"
  >
    <form
      class="flex min-h-0 flex-1 flex-col"
      autocomplete="off"
      @submit.prevent="action"
    >
      <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
        <div class="flex flex-col items-center gap-2 px-2 pb-1 pt-1 text-center">
          <ServerAvatar
            :name="item.name"
            :online="view.active"
            size="size-16"
            glyph="text-2xl"
          />
          <div class="flex max-w-full flex-col gap-0.5">
            <h3
              class="truncate text-lg font-bold leading-tight"
              :title="item.name"
            >
              {{ item.name }}
            </h3>
            <p class="text-xs text-base-content/60">
              {{ t('account')
              }}<span class="ml-1 font-medium text-base-content/85">{{
                item.username || t('noAccount')
              }}</span>
            </p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2">
            <span class="badge badge-soft badge-sm gap-1.5">
              <span
                class="status status-xs"
                :class="tone"
                aria-hidden="true"
              ></span
              >{{ label }}
            </span>
            <span
              class="badge badge-soft badge-sm font-mono font-normal tabular-nums"
              >{{ view.active ? view.latency : '—' }}</span
            >
          </div>
        </div>

        <section class="flex flex-col gap-2" :aria-label="t('routes')">
          <div class="flex min-h-11 items-center justify-between gap-2">
            <h3 class="flex min-w-0 items-baseline gap-2 text-sm font-bold">
              {{ t('routes')
              }}<span
                class="truncate text-xs font-normal text-base-content/65"
                >{{ t(data.manual ? 'manual' : 'priority') }}</span
              >
            </h3>
            <Button
              v-if="data.manual"
              :disabled="!!m.busy"
              size="sm"
              variant="soft"
              class="h-11 shrink-0 gap-1 px-2 text-xs"
              @click="m.change(null)"
            >
              <RotateCcw class="size-3.5" />{{ t('restore') }}
            </Button>
            <Button
              v-else-if="item.username"
              :disabled="!!m.busy"
              size="sm"
              variant="soft"
              class="h-11 shrink-0 px-2 text-xs"
              @click="scan()"
            >
              {{ t('all') }}
            </Button>
          </div>
          <ul class="list w-full gap-0 rounded-box bg-base-200 p-0">
            <li
              v-for="(r, index) in item.routes"
              :key="address(r)"
              class="list-row p-0"
            >
              <div class="col-span-full flex flex-col gap-2 px-3 py-3">
                <div class="flex min-w-0 items-center gap-2">
                  <span
                    class="badge badge-sm badge-ghost shrink-0 font-mono font-normal tabular-nums text-base-content/65"
                    >{{ index + 1 }}</span
                  >
                  <span
                    class="min-w-0 truncate text-sm font-semibold"
                    :title="r.name"
                    >{{ r.name }}</span
                  >
                  <Badge v-if="same(r, data.current)" tone="primary">
                    <Check class="size-3" />{{ t('current') }}
                  </Badge>
                  <span
                    v-if="result(r)"
                    class="ml-auto shrink-0 text-xs tabular-nums"
                    :class="
                      report(r)?.error ? 'text-error' : 'text-base-content/70'
                    "
                    >{{ result(r) }}</span
                  >
                </div>
                <div class="flex min-w-0 items-center gap-2">
                  <span
                    class="min-w-0 flex-1 select-text truncate font-mono text-xs text-base-content/65"
                    :title="address(r)"
                    >{{ address(r) }}</span
                  >
                  <div class="flex shrink-0 items-center gap-2">
                    <Button
                      v-if="view.active && !same(r, data.current)"
                      variant="soft"
                      size="sm"
                      class="h-11 min-w-11 shrink-0 px-2 text-xs"
                      :disabled="!!m.busy"
                      @click="m.change(r)"
                    >
                      {{ t('switchTo') }}
                    </Button>
                    <Button
                      v-if="item.username"
                      variant="ghost"
                      size="icon"
                      class="size-11 shrink-0 text-base-content/65 hover:text-base-content"
                      :disabled="!!m.busy"
                      :aria-label="t('check') + ' ' + r.name"
                      :title="t('check')"
                      @click="scan(r)"
                    >
                      <Activity class="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </li>
          </ul>
        </section>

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
      </div>

      <div
        class="flex items-center gap-2 border-t border-base-content/10 px-4 pb-5 pt-3"
      >
        <Button
          type="submit"
          :disabled="!!m.busy"
          variant="primary"
          class="h-11 min-w-0 flex-1"
          :aria-busy="m.busy ? 'true' : undefined"
        >
          <Spinner v-if="m.busy" />
          <Unplug v-else-if="view.active" class="size-4" />
          <Plug v-else class="size-4" />
          <span class="truncate">{{
            item.username ? view.action : t('accountNeeded')
          }}</span>
        </Button>
        <Button
          type="button"
          variant="soft"
          size="icon"
          class="size-11 shrink-0 rounded-full"
          :title="t('edit')"
          :aria-label="t('edit')"
          :disabled="!!m.busy"
          @click="emit('edit', item)"
        >
          <Pencil class="size-4" />
        </Button>
        <Button
          type="button"
          variant="soft"
          size="icon"
          class="size-11 shrink-0 rounded-full text-error"
          :title="m.active ? t('wait') : t('remove')"
          :aria-label="t('remove')"
          :disabled="!!m.busy"
          @click="m.active ? notify(t('wait'), true) : emit('remove')"
        >
          <Trash2 class="size-4" />
        </Button>
      </div>
    </form>
  </Dialog>
</template>
