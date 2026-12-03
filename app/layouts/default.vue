<script setup lang="ts">
import { play } from 'cuelume'
import NavHeader from '~/components/nav/NavHeader.vue'
import { useAvatarTransition } from '~/composables/visual/useAvatarTransition'

const route = useRoute()
const LazyCommandPalette = defineAsyncComponent(
  () => import('~/components/command/CommandPalette.vue'),
)
const commandPaletteLoaded = shallowRef(false)
const commandPaletteOpen = shallowRef(false)

useAvatarTransition(useTemplateRef('siteContent'))

useEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    play('toggle')
    commandPaletteLoaded.value = true
    commandPaletteOpen.value = !commandPaletteOpen.value
  } else if (commandPaletteOpen.value && event.key === 'Escape') {
    event.preventDefault()
    play('droplet')
    commandPaletteOpen.value = false
  }
})
</script>

<template>
  <div ref="siteContent">
    <NavHeader />
    <main>
      <slot />
    </main>
    <LazySiteFooter v-if="!route.meta.hideFooter" hydrate-on-visible />
  </div>
  <LazyCommandPalette v-if="commandPaletteLoaded" v-model:open="commandPaletteOpen" />
</template>
