<script setup lang="ts">
import avatarIcon from '@zyyv/ui/avatar-small.webp?no-inline'

useHead({
  link: [{ rel: 'icon', type: 'image/webp', href: avatarIcon }],
})
</script>

<template>
  <SiteRouteLoading />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
