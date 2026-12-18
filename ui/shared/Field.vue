<script setup>
defineProps({
  orientation: { type: String, default: 'vertical' },
})
</script>
<template>
  <fieldset
    class="fieldset min-w-0 gap-2 p-0"
    :class="orientation === 'horizontal' ? 'flex items-center justify-between' : ''"
  >
    <slot />
  </fieldset>
</template>
