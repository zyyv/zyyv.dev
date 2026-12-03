<script setup lang="ts">
import avatarSmall from '~/assets/media/avatar-small.webp?no-inline'
import user from '~/data/user.json'

defineProps<{ placement: 'header' | 'hero' }>()
</script>

<template>
  <span
    class="site-avatar"
    :class="placement === 'header' ? 'size-7' : 'size-full'"
    :data-avatar-placement="placement"
  >
    <img
      class="site-avatar__image"
      :class="{ 'animate-shape motion-reduce:animate-none': placement === 'hero' }"
      :src="placement === 'hero' ? user.avatar_url : avatarSmall"
      :alt="placement === 'hero' ? user.name : ''"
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
  pointer-events: none;
  transform-origin: top left;
}

.site-avatar__image {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}
</style>
