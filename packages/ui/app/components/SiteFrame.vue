<script setup lang="ts">
const textures = [
  'tottori-dunes',
  'red-horizon',
  'indigo-hour',
  'low-tide',
  'kyoto-dusk',
  'moss-light',
] as const
const textureIndex = shallowRef(0)
const route = useRoute()
const root = useTemplateRef<HTMLElement>('root')

defineExpose({ root })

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
  <div ref="root">
    <slot name="header" />
    <main>
      <slot />
    </main>
    <slot name="footer" />
  </div>
</template>
