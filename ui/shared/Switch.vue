<script setup>
defineOptions({ inheritAttrs: false })
defineProps({
  modelValue: Boolean,
  disabled: Boolean,
})
const emit = defineEmits(['update:modelValue'])
function change(event) {
  emit('update:modelValue', event.target.checked)
}
</script>
<template>
  <label
    class="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
  >
    <input
      v-bind="$attrs"
      type="checkbox"
      class="toggle toggle-primary"
      :checked="modelValue"
      :disabled="disabled"
      @change="change"
    />
  </label>
</template>
