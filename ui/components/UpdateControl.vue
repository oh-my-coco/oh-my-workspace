<script setup>
import { ref, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button, Prompt, Spinner } from '@omw/ui'
import { RefreshCw, ArrowUpCircle, Download } from '@lucide/vue'
import { invoke, getNative } from '../native'
import { notify } from '../feedback'
import { updater, beforeRestart, cancelRestart } from '../updates'
const props = defineProps({ m: Object, version: String, blocked: Boolean })
const native = getNative()
const { t } = useI18n()
const panel = ref({ state: 'idle' }),
  open = ref(false),
  progress = ref(''),
  percent = ref(null)
const phase = computed(() => panel.value.state)
const text = computed(
  () =>
    progress.value ||
    t(
      {
        error: 'retry',
        ready: 'updateReady',
        installing: 'installing',
        checking: 'checking',
        current: 'latest',
      }[phase.value] || 'update',
    ),
)
const label = computed(() =>
  phase.value === 'current' && props.version
    ? 'v' + props.version
    : text.value,
)
const tip = computed(() =>
  phase.value === 'current'
    ? t('update') + (props.version ? ' · v' + props.version : '')
    : label.value,
)
const manager = updater(
  async (cmd, args) => {
    if (cmd === 'install_update') {
      beforeRestart(
        localStorage,
        args.version,
        props.m.active ? props.m.selected : null,
      )
      try {
        return await invoke('install_update', args)
      } catch (e) {
        cancelRestart(localStorage)
        throw e
      }
    }
    const channel = new native.Channel()
    channel.onmessage = ([bytes, total]) => {
      if (manager.phase() !== 'checking') return
      percent.value = total
        ? Math.min(100, Math.floor((bytes * 100) / total))
        : null
      progress.value =
        percent.value === 100
          ? t('verifying')
          : t('progress', {
              value: total
                ? percent.value + '%'
                : (bytes / 1048576).toFixed(1) + ' MB',
            })
    }
    return invoke('prepare_update', { progress: channel })
  },
  (next) => {
    panel.value = next
    progress.value = ''
    percent.value = null
    if (
      next.state === 'ready' &&
      next.detail !== 'later' &&
      !props.blocked &&
      document.hasFocus()
    )
      open.value = true
    if (next.state === 'error') {
      if (next.detail === 'installError') props.m.fault = t(next.detail)
      else notify(t(next.detail), true)
    }
  },
)
function restart() {
  if (props.blocked || phase.value !== 'ready') return
  open.value = false
  void props.m.operate('installing', () => manager.install())
}
function later() {
  open.value = false
  manager.later()
}
onMounted(() => manager.check())
</script>
<template>
  <div class="flex items-center gap-0.5">
    <div
      v-if="phase === 'error'"
      class="tooltip tooltip-bottom"
      :data-tip="t('download')"
    >
      <Button
        variant="ghost"
        size="icon"
        class="size-11 shrink-0 rounded-full text-base-content/70"
        :aria-label="t('download')"
        :title="t('download')"
        @click="invoke('open_release').catch(() => notify(t('browser'), true))"
      >
        <Download class="size-5" />
      </Button>
    </div>
    <div class="tooltip tooltip-bottom" :data-tip="tip">
      <Button
        variant="ghost"
        size="icon"
        class="relative size-11 rounded-full"
        :class="
          phase === 'ready' ? 'text-base-content' : 'text-base-content/75'
        "
        :disabled="blocked || ['checking', 'installing'].includes(phase)"
        :aria-label="label"
        :title="tip"
        @click="phase === 'ready' ? (open = true) : manager.check()"
      >
        <Spinner v-if="['checking', 'installing'].includes(phase)" />
        <ArrowUpCircle v-else-if="phase === 'ready'" class="size-5 text-primary" />
        <RefreshCw v-else class="size-5" />
        <span class="sr-only">{{ label }}</span>
        <span
          v-if="phase === 'ready'"
          class="absolute right-2.5 top-2.5 size-2 rounded-full bg-primary"
          aria-hidden="true"
        ></span>
      </Button>
    </div>
    <progress
      v-if="progress"
      :value="percent ?? 0"
      max="100"
      class="progress progress-primary fixed inset-x-0 top-0 z-50 h-0.5"
      :aria-label="t('update')"
    />
    <Prompt
      v-if="open"
      :title="t('updateReady')"
      :detail="
        t('version') +
        ' v' +
        panel.version +
        '。' +
        t('verified') +
        (m.active ? t(m.selected.remember ? 'resume' : 'manualLogin') : '')
      "
      :cancel="t('later')"
      :action="t('restart')"
      @close="later"
      @confirm="restart"
    />
  </div>
</template>
