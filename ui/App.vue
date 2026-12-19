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
const headTone = computed(() => {
  if (['connecting', 'autoLogin'].includes(m.busy))
    return 'status-info animate-pulse'
  return m.active ? 'status-success' : 'status-neutral'
})
const headLabel = computed(() => {
  if (['connecting', 'autoLogin'].includes(m.busy)) return t(m.busy)
  if (m.active)
    return [t('connected'), m.selected?.name].filter(Boolean).join(' ')
  return t('offline')
})
const headText = computed(() => {
  if (['connecting', 'autoLogin'].includes(m.busy)) return 'text-info'
  return m.active ? 'text-success' : 'text-base-content/65'
})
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
    <header class="px-4 pb-2 pt-4">
      <div class="navbar min-h-0 gap-2 p-0">
        <div class="navbar-start w-auto min-w-0 flex-1 items-center gap-3">
          <div class="avatar avatar-placeholder shrink-0">
            <div class="size-12 rounded-full bg-base-200 text-primary">
              <BrandMark class="size-6" />
            </div>
          </div>
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="flex items-baseline gap-2">
              <h1 class="text-[22px] font-bold leading-tight">
                {{ $t('services') }}
              </h1>
              <span
                v-if="m.list.length"
                class="text-xs font-normal tabular-nums text-base-content/55"
                >{{ $t('hostsCount', { n: m.list.length }) }}</span
              >
            </span>
            <span
              class="flex min-w-0 items-center gap-1.5 text-xs"
              :class="headText"
            >
              <span
                class="status status-xs"
                :class="headTone"
                aria-hidden="true"
              ></span>
              <span class="truncate">{{ headLabel }}</span>
            </span>
          </div>
        </div>
        <div class="navbar-end w-auto shrink-0 items-center gap-1">
          <UpdateControl
            v-if="native"
            :version="version"
            :m="m"
            :blocked="blocked"
          />
          <div
            v-if="m.list.length"
            class="tooltip tooltip-bottom"
            :data-tip="m.active ? $t('wait') : $t('add')"
          >
            <Button
              variant="primary"
              size="icon"
              class="size-11 rounded-full"
              :aria-label="$t('add')"
              :title="m.active ? $t('wait') : $t('add')"
              :disabled="!!m.busy"
              @click="m.active ? notify($t('wait'), true) : edit()"
            >
              <Plus class="size-5" />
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
          <div class="avatar avatar-placeholder">
            <div class="size-20 rounded-full bg-primary/25 text-base-content">
              <BrandMark class="size-9" />
            </div>
          </div>
          <div class="flex flex-col gap-1.5">
            <h2 class="text-lg font-bold">{{ $t('none') }}</h2>
            <p class="text-sm leading-relaxed text-base-content/60">
              {{ $t('emptyHint') }}
            </p>
          </div>
          <Button
            variant="primary"
            class="h-11 gap-1.5 px-5"
            :disabled="!!m.busy"
            @click="edit()"
          >
            <Spinner v-if="m.busy" />
            <Plus v-else class="size-4" />{{ $t('add') }}
          </Button>
        </div>
      </div>
      <ul v-else class="list -mx-3 w-auto gap-0 p-0">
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
      class="dock mx-auto max-w-[405px] border-t border-base-content/10 bg-base-100"
      :aria-label="$t('services')"
    >
      <button
        type="button"
        class="dock-active font-semibold text-base-content"
        aria-current="page"
        @click="goHome"
      >
        <Layers class="size-5 text-primary" />
        <span class="dock-label text-xs">{{ $t('services') }}</span>
      </button>
      <div
        class="pointer-events-none text-base-content/55"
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
