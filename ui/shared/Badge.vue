<script setup>
defineProps({
  tone: { type: String, default: 'neutral' },
})
</script>
<template>
  <span
    class="badge badge-sm shrink-0"
    :class="{
      'badge-primary': tone === 'primary',
      'badge-soft badge-neutral': tone === 'neutral',
      'badge-soft badge-success': tone === 'success',
      'badge-soft badge-error': tone === 'error',
    }"
  >
    <slot />
  </span>
</template>
