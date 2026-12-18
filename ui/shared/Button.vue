<script setup>
import { computed } from 'vue'
const props = defineProps({
  variant: { type: String, default: 'default' },
  size: { type: String, default: 'md' },
  type: { type: String, default: 'button' },
})
const classes = computed(() => [
  {
    'btn-primary': props.variant === 'default',
    'btn-soft': props.variant === 'secondary',
    'btn-ghost': props.variant === 'ghost',
    'btn-error': props.variant === 'error',
    'btn-outline': props.variant === 'outline',
    'btn-neutral': props.variant === 'neutral',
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
