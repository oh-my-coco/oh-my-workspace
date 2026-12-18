<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { Plus, Server, Layers, LayoutGrid } from '@lucide/vue'
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyMedia,
  Toaster,
  Prompt,
  Spinner,
} from '@omw/ui'
import { workspace } from './workspace'
import { notify } from './feedback'
import { invoke, getNative } from './native'
import ServerGroup from './components/ServerGroup.vue'
import ServerEditor from './components/ServerEditor.vue'
import UpdateControl from './components/UpdateControl.vue'
import { useI18n } from 'vue-i18n'
const native = getNative()
const { t } = useI18n()
function goHome() {
  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
}
const m = workspace(invoke, localStorage, notify)
const editor = ref(false),
  editing = ref(),
  deleting = ref(false),
  expanded = ref(true),
  version = ref('')
const blocked = computed(
  () => !!(editor.value || deleting.value || m.fault || m.busy),
)
function edit(item) {
  editing.value = item
  editor.value = true
}
function toggle(item) {
  if (item.id === m.id) expanded.value = !expanded.value
  else if (!m.active) {
    m.select(item)
    expanded.value = true
  } else notify(t('wait'), true)
}
let timer
onMounted(async () => {
  if (!native) return
  try {
    version.value = await invoke('app_version')
  } catch (e) {
    notify(String(e), true)
  }
  await m.start(version.value)
  timer = setInterval(() => {
    if (!editor.value) void m.refresh()
  }, 1000)
  window.addEventListener('online', m.recheck)
})
onUnmounted(() => {
  clearInterval(timer)
  window.removeEventListener('online', m.recheck)
})
</script>
<template>
  <div
    class="mx-auto flex h-screen max-w-[405px] flex-col bg-background text-foreground"
  >
    <header class="flex items-center justify-between gap-2 px-5 pb-3 pt-5">
      <h1 class="flex items-center gap-2 text-2xl font-bold">
        {{ $t('services')
        }}<span
          v-if="m.list.length"
          class="text-sm font-normal text-muted-foreground"
          >{{ m.list.length }}</span
        >
      </h1>
      <Button
        v-if="m.list.length"
        variant="secondary"
        size="icon"
        class="size-11 rounded-full"
        :aria-label="$t('add')"
        :title="m.active ? $t('wait') : $t('add')"
        :disabled="!!m.busy || m.active"
        @click="edit()"
        ><Plus
      /></Button>
    </header>
    <main class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
      <Empty v-if="!m.list.length" class="border-none pb-16">
        <EmptyHeader
          ><EmptyMedia variant="icon" class="size-16 rounded-2xl"
            ><Server class="size-8" /></EmptyMedia
          ><EmptyTitle>{{ $t('none') }}</EmptyTitle></EmptyHeader
        >
        <Button size="lg" class="h-11" :disabled="!!m.busy" @click="edit()"
          ><Spinner v-if="m.busy" /><Plus v-else data-icon="inline-start" />{{
            $t('add')
          }}</Button
        >
      </Empty>
      <ServerGroup
        v-for="item in m.list"
        :key="item.id"
        :item="item"
        :m="m"
        :editing="editor"
        :expanded="item.id === m.id && expanded"
        @toggle="toggle(item)"
        @edit="edit(item)"
        @remove="deleting = true"
      />
    </main>
    <UpdateControl v-if="native" :version="version" :m="m" :blocked="blocked" />
    <nav
      class="grid grid-cols-2 border-t bg-card px-3 py-2"
      :aria-label="$t('services')"
    >
      <Button
        variant="ghost"
        class="h-14 flex-col gap-1 text-xs"
        aria-current="page"
        @click="goHome"
        ><Layers />{{ $t('services') }}</Button
      >
      <Button disabled variant="ghost" class="h-14 flex-col gap-1 text-xs"
        ><LayoutGrid />{{ $t('future') }}</Button
      >
    </nav>
    <ServerEditor
      v-if="editor"
      :m="m"
      :item="editing"
      @close="editor = false"
      @saved="() => { editor = false; expanded = true }"
    />
    <Prompt
      v-if="deleting"
      :title="$t('question')"
      :detail="m.selected.name + ' · ' + $t('clearProfile')"
      :action="$t('confirm')"
      :cancel="$t('cancel')"
      @close="deleting = false"
      @confirm="m.erase()"
    />
    <Prompt
      v-if="m.fault"
      :title="$t('failed')"
      :detail="m.fault"
      @close="m.fault = ''"
    />
    <Toaster theme="dark" position="top-center" :visible-toasts="1" />
  </div>
</template>
