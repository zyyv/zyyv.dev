<script setup lang="ts">
// Render unknown paths through the error page instead of leaving the router
// without a match, which keeps 404s indexable-safe and warning-free in dev.
throw createError({
  status: 404,
  statusText: 'Page Not Found',
  fatal: true,
})
</script>

<template>
  <!-- Setup throws before render; the template only satisfies Vue's render contract. -->
  <div />
</template>
