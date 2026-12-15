<script setup lang="ts">
import LoadingPreview from './LoadingPreview.vue'

const route = useRoute()

useSeoMeta({ title: 'Debug - Chris' })
</script>

<template>
  <div class="debug-page">
    <header class="debug-page__header">
      <h1>Debug</h1>
      <nav aria-label="Debug modules">
        <NuxtLink to="/debug#loading">Loading</NuxtLink>
        <NuxtLink to="/debug?error=moments#loading">Load errors</NuxtLink>
      </nav>
    </header>

    <LoadingPreview :key="String(route.query.error)" />
  </div>
</template>

<style scoped>
.debug-page {
  display: grid;
  gap: 3rem;
  width: min(44rem, calc(100% - 2rem));
  margin-inline: auto;
  padding-block: clamp(4rem, 11vw, 8rem);
}

.debug-page__header {
  display: grid;
  gap: 1.25rem;
}

.debug-page h1 {
  margin: 0;
  font-size: clamp(2.5rem, 8vw, 4.5rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.06em;
}

.debug-page nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.debug-page nav a {
  padding: 0.35rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--site-loading-ink) 26%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--site-background-horizon) 32%, transparent);
  color: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    background-color 140ms ease,
    border-color 140ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .debug-page nav a:hover {
    border-color: color-mix(in srgb, var(--site-loading-ink) 48%, transparent);
    background: color-mix(in srgb, var(--site-loading-ink) 10%, transparent);
  }
}
</style>
