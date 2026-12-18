<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { Plus, Layers, LayoutGrid } from '@lucide/vue'
import { Button, Toaster, Prompt, Spinner } from '@omw/ui'
import { useI18n } from 'vue-i18n'
import { workspace } from './workspace'
import { notify } from './feedback'
import { invoke, getNative } from './native'
import BrandMark from './components/BrandMark.vue'
import ServerCard from './components/ServerCard.vue'
import ServerDetail from './components/ServerDetail.vue'
import ServerEditor from './components/ServerEditor.vue'
import UpdateControl from './components/UpdateControl.vue'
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
    class="mx-auto flex h-dvh max-w-[405px] flex-col bg-base-100 text-base-content"
  >
    <header class="px-4 pb-3 pt-4">
      <div class="navbar min-h-0 gap-2 p-0">
        <div
          class="navbar-start w-auto min-w-0 flex-1 flex-col items-start gap-1"
        >
          <span
            class="flex min-w-0 max-w-full items-center gap-1.5 text-xs font-medium text-base-content/70"
          >
            <BrandMark class="size-4 shrink-0 text-primary" />
            <span class="truncate">Oh My Workspace</span>
          </span>
          <span class="flex items-center gap-2">
            <h1 class="text-2xl font-bold leading-none">{{ $t('services') }}</h1>
            <span
              v-if="m.list.length"
              class="text-xs font-normal tabular-nums text-base-content/60"
              >{{ $t('hostsCount', { n: m.list.length }) }}</span
            >
          </span>
        </div>
        <div class="navbar-end w-auto shrink-0 items-center gap-1">
          <UpdateControl
            v-if="native"
            :version="version"
            :m="m"
            :blocked="blocked"
          />
          <div
            class="tooltip tooltip-bottom"
            :data-tip="m.active ? $t('wait') : $t('add')"
          >
            <Button
              v-if="m.list.length"
              variant="primary"
              class="h-11 gap-1 px-3 text-sm"
              :aria-label="$t('add')"
              :title="m.active ? $t('wait') : $t('add')"
              :disabled="!!m.busy"
              @click="m.active ? notify($t('wait'), true) : edit()"
            >
              <Plus class="size-4" />{{ $t('addShort') }}
            </Button>
          </div>
        </div>
      </div>
    </header>
    <main class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-2">
      <div v-if="!m.list.length" class="hero flex-1">
        <div
          class="hero-content w-full max-w-[21rem] flex-col gap-4 px-1 text-center"
        >
          <BrandMark class="size-12 text-primary" />
          <div class="flex flex-col gap-1.5">
            <h2 class="text-lg font-bold">{{ $t('none') }}</h2>
            <p class="text-sm leading-relaxed text-base-content/60">
              {{ $t('emptyHint') }}
            </p>
          </div>
          <Button
            variant="primary"
            class="h-11 gap-1.5 px-4"
            :disabled="!!m.busy"
            @click="edit()"
          >
            <Spinner v-if="m.busy" />
            <Plus v-else class="size-4" />{{ $t('add') }}
          </Button>
        </div>
      </div>
      <ul
        v-else
        class="list w-full gap-0 rounded-box border border-base-content/10 bg-base-200 p-0"
      >
        <ServerCard
          v-for="item in m.list"
          :key="item.id"
          :item="item"
          :m="m"
          @open="openServer(item)"
        />
      </ul>
    </main>
    <div class="h-16 shrink-0" aria-hidden="true"></div>
    <nav
      class="dock mx-auto max-w-[405px] border-t border-base-content/10 bg-base-200"
      :aria-label="$t('services')"
    >
      <button
        type="button"
        class="dock-active font-semibold text-base-content"
        aria-current="page"
        @click="goHome"
      >
        <Layers class="size-5" />
        <span class="dock-label text-xs">{{ $t('services') }}</span>
      </button>
      <div
        class="pointer-events-none text-base-content/60"
        aria-hidden="true"
      >
        <LayoutGrid class="size-5" />
        <span class="dock-label text-xs">{{ $t('future') }}</span>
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
      :detail="$t('deleteDetail', { name: m.selected?.name || '' })"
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
