<script setup lang="ts">
import CommandPalette from '~/components/command/CommandPalette.vue'
import NavHeader from '~/components/nav/NavHeader.vue'
import { useAvatarTransition } from '~/composables/visual/useAvatarTransition'

useAvatarTransition(useTemplateRef('siteContent'))
</script>

<template>
  <div ref="siteContent">
    <NavHeader />
    <main>
      <slot />
    </main>
    <SiteFooter />
  </div>
  <CommandPalette />
</template>
