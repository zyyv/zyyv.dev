<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <SiteFrame>
    <template #header>
      <SiteHeader class="photos-header" site="photos">
        <template #photos-action>
          <PhotoHeaderViewToggle v-if="route.path === '/'" />
        </template>
      </SiteHeader>
    </template>
    <slot />
  </SiteFrame>
</template>

<style scoped>
.photos-header {
  --site-header-glass-surface: #f5f5f5;
}

:global(.dark .photos-header) {
  --site-header-glass-surface: #1e1e20;
}
</style>
