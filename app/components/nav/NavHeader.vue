<script setup lang="ts">
const route = useRoute()
const isHome = computed(() => route.path === '/')

const navigation = [
  { label: 'Posts', to: '/posts' },
  { label: 'Projects', to: '/projects' },
  { label: 'Photos', to: 'https://photos.zyyv.dev', external: true },
] as const

function currentSection(path: string) {
  if (route.path === path) return 'page'
  if (route.path.startsWith(`${path}/`)) return 'location'
}
</script>

<template>
  <div :class="{ 'site-header-hold': isHome }">
    <header class="site-header">
      <div v-if="route.meta.glassHeader" class="site-header__glass" aria-hidden="true" />
      <NuxtLink
        to="/"
        class="site-header__brand"
        aria-label="Chris — Home"
        :aria-current="isHome ? 'page' : undefined"
        data-cuelume-hover="tick"
        data-cuelume-toggle="page"
      >
        <MeAvatar v-if="!isHome" placement="header" />
        <span>Chris</span>
      </NuxtLink>

      <nav class="site-header__nav" aria-label="Site navigation">
        <NuxtLink
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          class="site-header__link"
          :aria-current="currentSection(item.to)"
          data-cuelume-hover="tick"
          :data-cuelume-toggle="'external' in item ? 'scan' : 'page'"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <div class="site-header__theme">
        <DarkToggle />
      </div>
    </header>
  </div>
</template>

<style scoped>
.site-header-hold {
  block-size: calc(var(--site-header-height) + var(--home-hero-hold, 0px));
  margin-block-end: calc(-1 * var(--home-hero-hold, 0px));
  pointer-events: none;
}

.site-header-hold .site-header {
  position: sticky;
  inset-block-start: 0;
  pointer-events: auto;
}

.site-header {
  --nav-accent: #a34457;

  position: relative;
  z-index: 3;
  display: grid;
  grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
  align-items: center;
  column-gap: clamp(0.25rem, 1.4vw, 1.5rem);
  width: min(calc(100% - 2rem), 68rem);
  height: var(--site-header-height);
  margin-inline: auto;
}

:global(.dark) .site-header {
  --nav-accent: #f3a5b4;
}

.site-header__glass {
  position: absolute;
  z-index: -1;
  inset: 0.6rem -0.75rem;
  /* border-radius: 1.15rem; */
  -webkit-backdrop-filter: blur(1.1rem);
  backdrop-filter: blur(1.1rem);
  pointer-events: none;
}

.site-header__brand {
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 0.5rem;
  min-height: 2.75rem;
  color: inherit;
  font-size: 1.125rem;
  font-weight: 650;
  letter-spacing: -0.055em;
  text-decoration: none;
}

.site-header__nav {
  display: flex;
  align-items: center;
  gap: clamp(0.125rem, 1.1vw, 1rem);
}

.site-header__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-inline: clamp(0.35rem, 1vw, 0.65rem);
  color: color-mix(in srgb, currentColor 68%, transparent);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  transition: color 180ms ease;
}

.site-header__link[aria-current] {
  color: inherit;
}

.site-header__link[aria-current]::after {
  position: absolute;
  inset: auto 0 0.35rem;
  width: 0.875rem;
  height: 2px;
  margin-inline: auto;
  border-radius: 1px;
  background: var(--nav-accent);
  content: '';
}

.site-header__theme {
  justify-self: end;
  width: 2.75rem;
  height: 2.75rem;
}

@media (hover: hover) and (pointer: fine) {
  .site-header__link:hover {
    color: inherit;
  }

  .site-header__brand:hover span {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

@media (max-width: 639.9px) {
  .site-header__glass {
    inset: 0.45rem -0.4rem;
    border-radius: 1rem;
  }

  .site-header__brand {
    font-size: 1rem;
  }

  .site-header__link {
    font-size: 0.8125rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-header-hold {
    block-size: auto;
    margin-block-end: 0;
  }

  .site-header-hold .site-header {
    position: relative;
  }

  .site-header__link {
    transition: none;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .site-header__glass {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
</style>
