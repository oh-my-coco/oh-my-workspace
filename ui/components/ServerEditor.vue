<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Plus } from '@lucide/vue'
import {
  Dialog,
  Field,
  FieldLabel,
  Button,
  Input,
  Switch,
  Spinner,
  Prompt,
} from '@omw/ui'
import RouteFields from './RouteFields.vue'
import { newRoute, draftFor, submission, reusable, same } from '../draft'
import { notify, reportResults } from '../feedback'
const props = defineProps({ m: Object, item: Object })
const emit = defineEmits(['close', 'saved'])
const { t } = useI18n(),
  m = props.m
const draft = ref(draftFor(props.item))
const reports = ref([]),
  removing = ref(null)
const previous = computed(() =>
  m.list.find((x) => x.auto && x.id !== draft.value.id),
)
const reuse = computed(() => reusable(draft.value, props.item, m.active))
const showNames = ref(!!props.item)
let dragIndex = null
watch(
  draft,
  () => {
    reports.value = []
  },
  { deep: true },
)
function move(from, to) {
  const rows = draft.value.routes
  if (m.busy || from === null || from === to || to < 0 || to >= rows.length)
    return
  rows.splice(to, 0, rows.splice(from, 1)[0])
  dragIndex = null
}
async function add() {
  const rows = draft.value.routes
  if (rows.length >= 8) return
  const r = newRoute(
    rows.length === 1 ? t('wan') : t('backup', { n: rows.length }),
    rows[0].port,
  )
  showNames.value = true
  rows.push(r)
  await nextTick()
  document.getElementById('host-' + r.key)?.focus()
}
async function submit(test = false, row) {
  if (m.busy) return
  let payload
  try {
    payload = submission(draft.value, m.data.current, m.active, props.item, row)
  } catch (e) {
    notify(e.message, true)
    return
  }
  if (test) {
    const result = await m.scan(payload.endpoint, payload.password, true)
    if (result) {
      reports.value = result
      reportResults(m, result)
    }
    return
  }
  if (await m.connect(payload)) emit('saved')
}
</script>
<template>
  <Dialog
    :title="t(item ? 'edit' : 'add')"
    :description="t('account') + ' · ' + t('routes')"
    :close-label="t('close')"
    :locked="!!m.busy"
    @close="emit('close')"
  >
    <form
      class="flex min-h-0 flex-1 flex-col"
      autocomplete="off"
      novalidate
      @submit.prevent="submit()"
    >
      <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-3">
        <fieldset class="flex min-w-0 flex-col gap-4" :disabled="!!m.busy">
          <Field>
            <FieldLabel for="name">{{ t('name') }}</FieldLabel>
            <Input
              id="name"
              v-model="draft.name"
              maxlength="40"
              :placeholder="t('example')"
            />
          </Field>
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold">{{ t('routes') }}</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="h-11"
                :disabled="draft.routes.length >= 8"
                @click="add"
              >
                <Plus class="size-4" />{{ t('addRoute') }}
              </Button>
            </div>
            <RouteFields
              v-for="(row, i) in draft.routes"
              :key="row.key"
              v-model="draft.routes[i]"
              :busy="!!m.busy"
              :index="i"
              :count="draft.routes.length"
              :show-name="showNames"
              :report="
                reports.find((p) =>
                  same(p.route, {
                    host: row.host.trim().toLowerCase(),
                    port: row.port,
                  }),
                )
              "
              @drag="(end) => (dragIndex = end ? null : i)"
              @drop-at="move(dragIndex, i)"
              @move="move(i, $event)"
              @remove="removing = i"
              @check="submit(true, row)"
            />
          </div>
          <Field>
            <FieldLabel for="username">{{ t('account') }}</FieldLabel>
            <Input
              id="username"
              v-model="draft.username"
              maxlength="64"
              autocapitalize="none"
              :spellcheck="false"
              :placeholder="t('username')"
            />
          </Field>
          <Field>
            <FieldLabel for="password">{{ t('password') }}</FieldLabel>
            <Input
              id="password"
              v-model="draft.password"
              type="password"
              autocomplete="off"
              :placeholder="t(reuse ? 'reuse' : 'enter')"
            />
          </Field>
          <div class="pb-1">
            <Field orientation="horizontal">
              <FieldLabel for="auto" class="flex min-h-11 flex-1 items-center">{{ t('auto') }}</FieldLabel>
              <Switch
                id="auto"
                v-model="draft.auto"
                :aria-label="t('auto')"
                :disabled="!!m.busy"
              />
            </Field>
            <p v-if="draft.auto && previous" class="mt-1 text-xs text-base-content/60">
              {{ t('only', { name: previous.name }) }}
            </p>
          </div>
        </fieldset>
      </div>
      <footer class="flex justify-end gap-2 border-t border-base-300 p-3">
        <Button
          variant="ghost"
          :disabled="!!m.busy"
          class="h-11 px-3"
          @click="emit('close')"
        >
          {{ t('cancel') }}
        </Button>
        <Button
          type="button"
          variant="secondary"
          class="h-11 px-3"
          :disabled="!!m.busy"
          @click="submit(true)"
        >
          <Spinner v-if="m.busy === 'testing'" />{{ t('test') }}
        </Button>
        <Button type="submit" class="h-11 px-3" :disabled="!!m.busy">
          <Spinner v-if="m.busy && m.busy !== 'testing'" />{{
            t(m.active ? 'save' : 'submit')
          }}
        </Button>
      </footer>
    </form>
  </Dialog>
  <Prompt
    v-if="removing !== null"
    :title="t('question')"
    :detail="draft.routes[removing].name || t('removeRoute')"
    :action="t('confirm')"
    :cancel="t('cancel')"
    destructive
    @confirm="
      () => {
        draft.routes.splice(removing, 1)
        removing = null
      }
    "
    @close="removing = null"
  />
</template>
