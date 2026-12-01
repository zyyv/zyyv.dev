<script setup lang="ts">
import CommandPalette from '~/components/command/CommandPalette.vue'
import SiteVgpuBackground from '~/components/SiteVgpuBackground.vue'
import NavHeader from '~/components/nav/NavHeader.vue'
</script>

<template>
  <SiteVgpuBackground />
  <div class="site-content">
    <NavHeader />
    <main>
      <slot />
    </main>
    <SiteFooter />
  </div>
  <CommandPalette />
</template>

<style scoped>
.site-content {
  position: relative;
  z-index: 1;
}
</style>
