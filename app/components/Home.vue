<script setup lang="ts">
import HomeHero from './home/HomeHero.vue'
import HomeJournal from './home/HomeJournal.vue'

const { data: posts } = await useAsyncData('home-recent-posts', () =>
  queryCollection('posts')
    .order('date', 'DESC')
    .limit(3)
    .select('path', 'title', 'description', 'date', 'lang')
    .all(),
)
</script>

<template>
  <div class="home-page">
    <HomeHero />
    <HomeJournal :posts="posts ?? []" />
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
