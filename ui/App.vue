<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { Plus, Server, Layers, LayoutGrid } from '@lucide/vue'
import { Button, Toaster, Prompt, Spinner } from '@omw/ui'
import { workspace } from './workspace'
import { notify } from './feedback'
import { invoke, getNative } from './native'
import ServerCard from './components/ServerCard.vue'
import ServerDetail from './components/ServerDetail.vue'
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
  detailOpen = ref(false),
  version = ref('')
const blocked = computed(
  () =>
    !!(
      editor.value ||
      deleting.value ||
      detailOpen.value ||
      m.fault ||
      m.busy
    ),
)
function openServer(item) {
  if (item.id !== m.id) {
    if (m.active) return notify(t('wait'), true)
    m.select(item)
  }
  detailOpen.value = true
}
function edit(item) {
  detailOpen.value = false
  editing.value = item
  editor.value = true
}
async function removeServer() {
  deleting.value = false
  detailOpen.value = false
  await m.erase()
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
    class="mx-auto flex h-screen max-w-[405px] flex-col bg-base-100 text-base-content"
  >
    <header class="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
      <h1 class="flex items-baseline gap-2 text-xl font-bold">
        {{ $t('services')
        }}<span
          v-if="m.list.length"
          class="text-sm font-normal text-base-content/60"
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
      >
        <Plus class="size-4" />
      </Button>
    </header>
    <main class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-2">
      <div
        v-if="!m.list.length"
        class="flex flex-1 flex-col items-center justify-center gap-4 px-6 pb-16 text-center"
      >
        <div
          class="grid size-16 place-items-center rounded-box bg-base-200 text-base-content/70"
        >
          <Server class="size-8" />
        </div>
        <p class="font-bold">{{ $t('none') }}</p>
        <Button
          size="lg"
          class="h-11"
          :disabled="!!m.busy"
          @click="edit()"
        >
          <Spinner v-if="m.busy" />
          <Plus v-else class="size-4" />{{ $t('add') }}
        </Button>
      </div>
      <ServerCard
        v-for="item in m.list"
        :key="item.id"
        :item="item"
        :m="m"
        @open="openServer(item)"
      />
    </main>
    <UpdateControl v-if="native" :version="version" :m="m" :blocked="blocked" />
    <nav
      class="grid grid-cols-2 gap-1 border-t border-base-300 bg-base-200 px-2 py-1.5"
      :aria-label="$t('services')"
    >
      <Button
        variant="ghost"
        class="h-14 flex-col gap-1 text-xs"
        aria-current="page"
        @click="goHome"
      >
        <Layers class="size-5" />{{ $t('services') }}
      </Button>
      <div
        class="flex h-14 flex-col items-center justify-center gap-1 text-xs text-base-content/55"
        aria-disabled="true"
      >
        <LayoutGrid class="size-5" />{{ $t('future') }}
      </div>
    </nav>
    <ServerEditor
      v-if="editor"
      :m="m"
      :item="editing"
      @close="editor = false"
      @saved="editor = false"
    />
    <ServerDetail
      v-if="detailOpen && m.selected"
      :m="m"
      :item="m.selected"
      @close="detailOpen = false"
      @edit="edit"
      @remove="deleting = true"
    />
    <Prompt
      v-if="deleting"
      :title="$t('question')"
      :detail="(m.selected?.name || '') + ' · ' + $t('clearProfile')"
      :action="$t('confirm')"
      :cancel="$t('cancel')"
      destructive
      @close="deleting = false"
      @confirm="removeServer"
    />
    <Prompt
      v-if="m.fault"
      :title="$t('failed')"
      :detail="m.fault"
      :action="$t('ok')"
      @close="m.fault = ''"
      @confirm="m.fault = ''"
    />
    <Toaster />
  </div>
</template>
