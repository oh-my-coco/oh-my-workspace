<script setup>
import { computed } from 'vue'
const props = defineProps({
  variant: { type: String, default: 'ghost' },
  size: { type: String, default: 'md' },
  type: { type: String, default: 'button' },
})
const variants = {
  primary: 'btn-primary',
  soft: 'btn-soft',
  ghost: 'btn-ghost',
  neutral: 'btn-neutral',
  outline: 'btn-outline',
  error: 'btn-error',
}
const classes = computed(() => [
  variants[props.variant] || '',
  {
    'btn-sm': props.size === 'sm',
    'btn-lg': props.size === 'lg',
    'btn-square': props.size === 'icon',
  },
])
</script>
<template>
  <button :type="type" class="btn" :class="classes">
    <slot />
  </button>
</template>
