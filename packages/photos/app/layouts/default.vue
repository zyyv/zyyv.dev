<script setup lang="ts">
import type { SiteLink } from '@zyyv/ui/site'

const route = useRoute()
const { authenticated, refreshSession } = useAdminSession()
const extraLinks = computed<SiteLink[]>(() =>
  authenticated.value ? [{ label: 'Admin', to: '/admin' }] : [],
)

let themeClicks = 0
const { start: resetThemeClicks, stop: stopReset } = useTimeoutFn(
  () => {
    themeClicks = 0
  },
  1500,
  { immediate: false },
)

function handleThemeToggle() {
  themeClicks += 1
  if (themeClicks === 4) {
    stopReset()
    themeClicks = 0
    void navigateTo('/admin')
    return
  }
  resetThemeClicks()
}

// Admin pages render on the client and need to know the session up front.
if (route.path.startsWith('/admin')) await refreshSession()
else onMounted(() => void refreshSession())
</script>

<template>
  <SiteFrame>
    <template #header>
      <SiteHeader
        class="photos-header"
        site="photos"
        :extra-links="extraLinks"
        @theme-toggle="handleThemeToggle"
      >
        <template #photos-action>
          <PhotoHeaderViewToggle v-if="route.path === '/'" />
        </template>
        <template #actions>
          <PhotoHeaderLogout />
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
