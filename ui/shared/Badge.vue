<script setup>
defineProps({
  tone: { type: String, default: 'neutral' },
})
</script>
<template>
  <span
    class="badge badge-sm badge-soft"
    :class="tone === 'primary' ? 'badge-primary' : 'badge-neutral'"
  >
    <slot />
  </span>
</template>
