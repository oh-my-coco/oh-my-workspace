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
  <div class="flex items-center gap-1">
    <Button
      v-if="phase === 'error'"
      variant="ghost"
      size="icon"
      class="size-11 shrink-0 text-base-content/60"
      :aria-label="t('download')"
      :title="t('download')"
      @click="invoke('open_release').catch(() => notify(t('browser'), true))"
    >
      <Download class="size-4" />
    </Button>
    <Button
      variant="ghost"
      size="sm"
      class="h-11 gap-1.5 px-2 text-xs font-medium"
      :class="
        phase === 'ready' ? 'text-base-content' : 'text-base-content/70'
      "
      :disabled="blocked || ['checking', 'installing'].includes(phase)"
      :title="
        phase === 'current'
          ? t('update') + (version ? ' · v' + version : '')
          : text
      "
      @click="phase === 'ready' ? (open = true) : manager.check()"
    >
      <Spinner v-if="['checking', 'installing'].includes(phase)" />
      <ArrowUpCircle v-else-if="phase === 'ready'" class="size-4 text-primary" />
      <RefreshCw v-else class="size-4" />
      <span>{{ label }}</span>
    </Button>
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
