<script setup lang="ts">
import HomeHero from './home/HomeHero.vue'
</script>

<template>
  <div class="home-page w-full min-w-0 overflow-x-clip text-red/20">
    <HomeHero />
  </div>
</template>

<style scoped>
.home-page {
  background: transparent;
  color: #11110f;
}

:global(body:has(.home-page)) {
  background-color: #e9e9e5;
  background-image: none;
}

:global(.dark .home-page) {
  background: transparent;
  color: #e9e9e5;
}

:global(.dark body:has(.home-page)) {
  background-color: #11110f;
  background-image: none;
}
</style>
