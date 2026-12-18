<script setup>
defineProps({
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
})
const emit = defineEmits(['update:modelValue'])
function input(event) {
  emit('update:modelValue', event.target.value)
}
</script>
<template>
  <input
    :type="type"
    :value="modelValue"
    class="input h-11 w-full text-sm"
    @input="input"
  />
</template>
