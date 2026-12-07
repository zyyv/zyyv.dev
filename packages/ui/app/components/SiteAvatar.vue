<script setup lang="ts">
import avatarSmall from '../assets/avatar-small.webp?no-inline'

defineProps<{ placement: 'header' | 'hero'; src?: string; alt?: string }>()
</script>

<template>
  <span class="site-avatar" :data-avatar-placement="placement">
    <img
      class="site-avatar__image"
      :class="{ 'animate-shape motion-reduce:animate-none': placement === 'hero' }"
      :src="src || avatarSmall"
      :alt="alt || ''"
      width="1000"
      height="1000"
      :fetchpriority="placement === 'hero' ? 'high' : undefined"
    />
  </span>
</template>

<style scoped>
.site-avatar {
  display: block;
  flex: none;
  width: 100%;
  height: 100%;
  pointer-events: none;
  transform-origin: top left;
}

.site-avatar[data-avatar-placement='header'] {
  width: 1.75rem;
  height: 1.75rem;
}

.site-avatar__image {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}
</style>
