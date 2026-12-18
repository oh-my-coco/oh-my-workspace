<script setup>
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
  <input
    type="checkbox"
    class="toggle toggle-primary"
    :checked="modelValue"
    :disabled="disabled"
    @change="change"
  />
</template>
