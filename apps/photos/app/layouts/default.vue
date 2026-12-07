<script setup lang="ts">
const route = useRoute()
const { refreshSession } = useAdminSession()

// Admin pages are client-only and render authenticated UI immediately, so the
// session must be known before they mount. The gallery only needs it to decide
// whether to show the admin entry, which can wait for hydration.
if (route.path.startsWith('/admin')) await refreshSession()
else onMounted(() => void refreshSession())
</script>

<template>
  <SiteBackground />
  <div class="site-content">
    <SiteHeader />
    <main>
      <slot />
    </main>
  </div>
</template>

<style scoped>
.site-content {
  position: relative;
  z-index: 1;
}
</style>
