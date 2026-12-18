<script setup>
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Check,
  WifiOff,
} from '@lucide/vue'
import { Button, Field, FieldLabel, Input } from '@omw/ui'
import { display } from '../model'
import { ref } from 'vue'
const props = defineProps({
  index: Number,
  count: Number,
  showName: Boolean,
  report: Object,
  busy: Boolean,
})
const row = defineModel({ type: Object, required: true })
const emit = defineEmits(['move', 'remove', 'check', 'dropAt', 'drag'])
const over = ref(false)
function drag(e) {
  if (props.busy) return e.preventDefault()
  e.dataTransfer.setData('text/plain', 'route')
  e.dataTransfer.effectAllowed = 'move'
  emit('drag')
}
</script>
<template>
  <div
    class="flex flex-col gap-2"
    :class="{
      'rounded-box outline-2 outline-offset-2 outline-primary': over,
      'rounded-box border border-base-content/10 p-3': count > 1,
    }"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="
      () => {
        over = false
        emit('dropAt')
      }
    "
  >
    <div v-if="count > 1" class="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        class="size-11 shrink-0 cursor-grab"
        draggable="true"
        :aria-label="$t('drag')"
        :title="$t('drag')"
        @dragstart="drag"
        @dragend="
          () => {
            over = false
            emit('drag', true)
          }
        "
      >
        <GripVertical class="size-4" /><span class="text-xs tabular-nums">{{
          index + 1
        }}</span>
      </Button>
      <Input
        v-model="row.name"
        maxlength="24"
        :aria-label="$t('routeName')"
        :placeholder="$t('routeName')"
        class="min-w-0 flex-1"
      />
      <Button
        variant="ghost"
        size="icon"
        class="size-11 shrink-0"
        :disabled="index === 0"
        :title="$t('up')"
        :aria-label="$t('up')"
        @click="emit('move', index - 1)"
      >
        <ArrowUp class="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        class="size-11 shrink-0"
        :disabled="index === count - 1"
        :title="$t('down')"
        :aria-label="$t('down')"
        @click="emit('move', index + 1)"
      >
        <ArrowDown class="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        class="size-11 shrink-0"
        :disabled="count === 1"
        :aria-label="$t('removeRoute')"
        :title="$t('removeRoute')"
        @click="emit('remove')"
      >
        <Trash2 class="size-4" />
      </Button>
    </div>
    <Field v-if="count === 1 && showName">
      <FieldLabel :for="'route-' + row.key">{{ $t('routeName') }}</FieldLabel>
      <Input
        :id="'route-' + row.key"
        v-model="row.name"
        maxlength="24"
        :aria-label="$t('routeName')"
      />
    </Field>
    <div class="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3">
      <Field class="min-w-0">
        <FieldLabel :for="'host-' + row.key">{{ $t('address') }}</FieldLabel>
        <Input
          :id="'host-' + row.key"
          v-model="row.host"
          :aria-label="$t('host')"
          :placeholder="$t('host')"
          :spellcheck="false"
          autocapitalize="none"
        />
      </Field>
      <Field class="min-w-0">
        <FieldLabel :for="'port-' + row.key">{{ $t('port') }}</FieldLabel>
        <Input
          :id="'port-' + row.key"
          v-model="row.port"
          inputmode="numeric"
          maxlength="5"
          :aria-label="$t('port')"
          class="tabular-nums"
        />
      </Field>
    </div>
    <div v-if="count > 1 || report" class="flex items-center justify-end gap-2">
      <WifiOff
        v-if="report?.error"
        class="size-4 shrink-0 text-error"
        :aria-label="$t('routeFailure')"
      />
      <span v-if="report?.error" class="text-xs text-error">{{
        $t('routeFailure')
      }}</span>
      <output
        v-else-if="report"
        class="flex items-center gap-1.5 text-xs tabular-nums"
      >
        <Check class="size-4 text-success" />{{
          display({ state: 'connected', ms: report.ms }).latency
        }}
      </output>
      <Button
        v-if="count > 1"
        type="button"
        variant="soft"
        size="sm"
        class="h-11"
        :aria-label="$t('check') + ' ' + row.name"
        @click="emit('check')"
      >
        {{ $t('check') }}
      </Button>
    </div>
  </div>
</template>
