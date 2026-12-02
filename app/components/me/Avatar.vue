<script setup lang="ts">
defineProps<{ placement: 'header' | 'hero' }>()
</script>

<template>
  <img
    class="site-avatar"
    :class="placement === 'header' ? 'size-7' : 'size-full'"
    :data-avatar-placement="placement"
    src="/avatar.webp"
    :alt="placement === 'hero' ? 'Chris' : ''"
    width="1000"
    height="1000"
    :fetchpriority="placement === 'hero' ? 'high' : undefined"
  />
</template>

<style scoped>
.site-avatar {
  display: block;
  flex: none;
  border-radius: 50%;
  object-fit: cover;
  pointer-events: none;
  transform-origin: top left;
}
</style>
