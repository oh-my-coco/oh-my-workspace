<script setup>
defineProps({
  orientation: { type: String, default: 'vertical' },
})
</script>
<template>
  <div
    :class="
      orientation === 'horizontal'
        ? 'flex min-h-11 items-center justify-between gap-3'
        : 'flex flex-col gap-1'
    "
  >
    <slot />
  </div>
</template>
