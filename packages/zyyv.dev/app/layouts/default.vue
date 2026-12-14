<script setup lang="ts">
import { useAvatarTransition } from '~/composables/visual/useAvatarTransition'

const route = useRoute()
const LazyCommandPalette = defineAsyncComponent(
  () => import('~/components/command/CommandPalette.vue'),
)
const commandPaletteLoaded = shallowRef(false)
const commandPaletteOpen = shallowRef(false)
const siteContent = useTemplateRef('siteContent')

useAvatarTransition(computed(() => siteContent.value?.root ?? null))

useEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    commandPaletteLoaded.value = true
    commandPaletteOpen.value = !commandPaletteOpen.value
  } else if (commandPaletteOpen.value && event.key === 'Escape') {
    event.preventDefault()
    commandPaletteOpen.value = false
  }
})
</script>

<template>
  <SiteFrame ref="siteContent">
    <template #header>
      <SiteHeader site="main" />
    </template>
    <slot />
    <template #footer>
      <LazySiteFooter v-if="!route.meta.hideFooter" />
    </template>
  </SiteFrame>
  <LazyCommandPalette v-if="commandPaletteLoaded" v-model:open="commandPaletteOpen" />
</template>
