<script setup lang="ts">
import { domAnimation, LazyMotion } from 'motion-v'
import HomeHero from './home/HomeHero.vue'
import HomeJournal from './home/HomeJournal.vue'

const { data: posts, status } = await useLazyAsyncData('home-recent-posts', () =>
  $fetch('/api/recent-posts'),
)
const loading = computed(
  () => !posts.value && (status.value === 'idle' || status.value === 'pending'),
)
</script>

<template>
  <div class="home-page">
    <LazyMotion :features="domAnimation">
      <HomeHero />
    </LazyMotion>
    <HomeJournal :posts="posts ?? []" :loading="loading" />
  </div>
</template>

<style scoped>
.home-page {
  --home-gutter: clamp(0.625rem, 2vw, 1.75rem);
  --home-frame: calc(100% - var(--home-gutter) * 2);
  --home-reading: min(calc(100% - clamp(3rem, 9vw, 7rem)), 52rem);

  width: 100%;
  min-width: 0;
}

:global(body:has(.home-page)) {
  --site-header-height: 3.75rem;
  --home-hero-hold: 360px;
}

@media (prefers-reduced-motion: reduce) {
  :global(html:has(.home-page)) {
    scroll-behavior: auto;
  }
}
</style>
