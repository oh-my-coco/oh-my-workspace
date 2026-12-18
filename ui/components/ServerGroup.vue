<script setup>
import { ref, computed, watch } from 'vue'
import {
  Server,
  ChevronDown,
  ShieldCheck,
  Unplug,
  Plug,
  Route,
  Trash2,
  Pencil,
  Activity,
  WifiOff,
  Check,
  KeyRound,
  RotateCcw,
} from '@lucide/vue'
import { Button, Input, Badge, Spinner, Field, FieldLabel } from '@omw/ui'
import { useI18n } from 'vue-i18n'
import { same, address } from '../draft'
import { display } from '../model'
import { notify, reportResults } from '../feedback'
const props = defineProps({ item: Object, m: Object, expanded: Boolean, editing: Boolean })
const emit = defineEmits(['edit', 'toggle', 'remove'])
const { t } = useI18n()
const password = ref('')
watch(() => props.editing || !props.expanded, clear => { if (clear) password.value = '' })
const m = props.m
const here = computed(() => props.item.id === m.id)
const data = computed(() => (here.value ? m.data : { state: 'offline' }))
const view = computed(() => display(data.value))
const selected = computed(() =>
  props.item.routes.find((r) => same(r, data.value.current)),
)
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
  <section class="shrink-0 rounded-2xl bg-card text-card-foreground">
    <button
      class="flex w-full min-w-0 items-center gap-3 rounded-2xl p-4 text-left transition-colors hover:bg-accent focus-visible:outline-ring"
      :aria-expanded="expanded"
      :disabled="!!m.busy"
      @click="() => { password = ''; emit('toggle') }"
    >
      <span
        class="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary"
        ><Server class="size-5"
      /></span>
      <span class="flex min-w-0 flex-1 flex-col gap-1"
        ><strong class="truncate" :title="item.name">{{ item.name }}</strong>
        <span
          class="flex items-center gap-1.5 truncate text-xs text-muted-foreground"
          ><ShieldCheck v-if="selected" class="size-4" /><KeyRound
            v-else-if="item.remember"
            class="size-3"
          />
          {{
            here && ['connecting', 'autoLogin'].includes(m.busy)
              ? t(m.busy)
              : view.label
          }}
          ·
          {{
            selected ? view.latency : t('count', { n: item.routes.length })
          }}</span
        ></span
      >
      <ChevronDown
        class="size-4 transition-transform"
        :class="{ 'rotate-180': expanded }"
      />
    </button>
    <div v-if="expanded" class="flex flex-col gap-3 px-4 pb-4">
      <div class="flex items-center justify-between border-t pt-2">
        <div class="flex min-w-0 items-center gap-2 text-sm">
          <Route class="size-4" />{{ t('routes')
          }}<span class="truncate text-xs text-muted-foreground">{{
            t(data.manual ? 'manual' : 'priority')
          }}</span>
        </div>
        <Button
          v-if="data.manual"
          :disabled="!!m.busy"
          size="sm"
          variant="ghost"
          class="h-11"
          @click="m.change(null)"
          ><RotateCcw />{{ t('restore') }}</Button
        >
        <Button
          v-else-if="item.username"
          :disabled="!!m.busy"
          size="sm"
          variant="ghost"
          class="h-11"
          @click="scan()"
          >{{ t('all') }}</Button
        >
      </div>
      <div
        v-for="r in item.routes"
        :key="address(r)"
        class="flex min-w-0 items-center gap-1"
      >
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <div class="flex items-center gap-2 text-sm">
            <span class="truncate" :title="r.name">{{ r.name }}</span
            ><Badge v-if="same(r, data.current)" variant="secondary"
              ><Check />{{ t('current') }}</Badge
            >
          </div>
          <span
            class="select-text truncate text-xs text-muted-foreground"
            :title="address(r)"
            >{{ address(r) }}</span
          >
        </div>
        <span
          class="flex items-center gap-1 text-xs tabular-nums text-muted-foreground"
          ><WifiOff
            v-if="report(r)?.error && !same(r, data.current)"
            class="size-3"
          />{{ result(r) }}</span
        >
        <Button
          v-if="item.username"
          size="icon"
          variant="ghost"
          class="size-11"
          :disabled="!!m.busy"
          :aria-label="t('check') + ' ' + r.name"
          :title="t('check')"
          @click="scan(r)"
          ><Activity
        /></Button>
        <Button
          v-if="view.active && !same(r, data.current)"
          size="sm"
          variant="secondary"
          class="h-11"
          :disabled="!!m.busy"
          @click="m.change(r)"
          >{{ t('switchTo') }}</Button
        >
      </div>
      <Button
        v-if="data.manual"
        variant="ghost"
        :disabled="!!m.busy"
        @click="scan()"
        >{{ t('all') }}</Button
      >
      <form
        class="flex flex-col gap-3 pt-1"
        autocomplete="off"
        @submit.prevent="action"
      >
        <div v-if="item.username" class="flex items-baseline gap-4 border-t pt-3 text-sm">
          <span class="shrink-0 font-medium">{{ t('account') }}</span>
          <span class="min-w-0 select-text break-all">{{ item.username }}</span>
        </div>
        <Field v-if="!view.active && item.username" class="gap-1.5"
          ><FieldLabel for="loginPass">{{ t('password') }}</FieldLabel>
          <Input
            id="loginPass"
            v-model="password"
            class="h-11"
            type="password"
            :disabled="!!m.busy"
            :placeholder="item.remember ? t('keychain') : t('enter')"
            autocomplete="off"
        /></Field>
        <div class="flex items-center gap-2">
          <Button
            type="submit"
            :disabled="!!m.busy"
            :variant="view.active ? 'secondary' : 'default'"
            class="h-11 flex-1"
            ><Spinner v-if="m.busy" /><Unplug v-else-if="view.active" /><Plug
              v-else
            />{{
              m.busy
                ? t(m.busy)
                : item.username
                  ? view.action
                  : t('accountNeeded')
            }}</Button
          >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="size-11"
            :title="t('edit')"
            :aria-label="t('edit')"
            :disabled="!!m.busy"
            @click="() => { password = ''; emit('edit') }"
            ><Pencil
          /></Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="size-11"
            :title="t('remove')"
            :aria-label="t('remove')"
            :disabled="!!m.busy || m.active"
            @click="emit('remove')"
            ><Trash2
          /></Button>
        </div>
      </form>
    </div>
  </section>
</template>
