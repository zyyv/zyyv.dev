<script setup lang="ts">
const textures = [
  'tottori-dunes',
  'red-horizon',
  'indigo-hour',
  'low-tide',
  'kyoto-dusk',
  'moss-light',
  'kelp-forest',
] as const
const textureIndex = shallowRef(0)
const route = useRoute()

useHead(() => ({
  bodyAttrs: { 'data-site-texture': textures[textureIndex.value] },
}))

watch(
  () => route.path,
  () => {
    const offset = 1 + Math.floor(Math.random() * (textures.length - 1))
    textureIndex.value = (textureIndex.value + offset) % textures.length
  },
)
</script>

<template>
  <NuxtLoadingIndicator color="var(--site-loading-gradient)" :height="1" :throttle="100" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
