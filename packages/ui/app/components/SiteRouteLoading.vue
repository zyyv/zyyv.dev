<script setup lang="ts">
import SiteLoading from './SiteLoading.vue'

const { isLoading, progress } = useLoadingIndicator({ throttle: 100, hideDelay: 160 })
</script>

<template>
  <SiteLoading variant="bar" :active="isLoading" :progress="progress" label="Loading page…" />
</template>
