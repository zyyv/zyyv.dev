<script setup lang="ts">
import avatarIcon from '@zyyv/ui/avatar-small.webp?no-inline'

useHead({
  link: [{ rel: 'icon', type: 'image/webp', href: avatarIcon }],
})
</script>

<template>
  <NuxtLoadingIndicator color="var(--site-loading-gradient)" :height="1" :throttle="100" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
