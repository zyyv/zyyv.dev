<script setup lang="ts">
const route = useRoute()
const { authenticated, mutating, refreshSession, logout } = useAdminSession()
const { mainSiteUrl } = useRuntimeConfig().public

const externalNavigation = [
  { label: 'Projects', href: `${mainSiteUrl}/projects` },
  { label: 'Posts', href: `${mainSiteUrl}/posts` },
] as const

const { mode: photosViewMode, togglePhotosView } = usePhotosViewMode()
const nextPhotosMode = computed(() => getNextPhotosViewMode(photosViewMode.value))

const isAdminRoute = computed(() => route.path.startsWith('/admin'))
const isGalleryRoute = computed(() => route.path === '/')

const photosModeIcon = computed(() => {
  if (photosViewMode.value === 'map') return 'i-hugeicons:globe-02'
  if (photosViewMode.value === 'ripplable') return 'i-hugeicons:ai-magic'
  return 'i-hugeicons:image-03'
})

const photosToggleLabel = computed(() =>
  nextPhotosMode.value === 'waterfall'
    ? 'Switch photos to waterfall view'
    : nextPhotosMode.value === 'ripplable'
      ? 'Switch photos to Ripplable view'
      : 'Switch photos to map view',
)
</script>

<template>
  <header class="site-header">
    <a
      :href="mainSiteUrl"
      class="site-header__brand"
      aria-label="Chris — Home"
      data-cuelume-hover="tick"
      data-cuelume-toggle="page"
    >
      <img
        class="site-header__avatar animate-shape"
        src="/avatar.webp"
        alt=""
        width="1000"
        height="1000"
        decoding="async"
      />
      <span class="site-header__name">Chris</span>
    </a>

    <nav class="site-header__nav" aria-label="Site navigation">
      <NuxtLink
        to="/"
        class="site-header__link"
        :aria-current="isGalleryRoute ? 'page' : undefined"
        data-cuelume-hover="tick"
        data-cuelume-toggle="page"
      >
        Photos
      </NuxtLink>
      <a
        v-for="item in externalNavigation"
        :key="item.href"
        :href="item.href"
        class="site-header__link"
        data-cuelume-hover="tick"
        data-cuelume-toggle="page"
      >
        {{ item.label }}
      </a>
      <NuxtLink
        v-if="authenticated"
        to="/admin"
        class="site-header__link"
        :aria-current="isAdminRoute ? 'page' : undefined"
        data-cuelume-hover="tick"
        data-cuelume-toggle="page"
      >
        Admin
      </NuxtLink>
    </nav>

    <div class="site-header__actions">
      <button
        v-if="isGalleryRoute"
        type="button"
        class="site-header__action"
        :aria-label="photosToggleLabel"
        :title="photosToggleLabel"
        data-cuelume-hover="tick"
        data-cuelume-toggle="toggle"
        @click="togglePhotosView"
      >
        <i :class="photosModeIcon" aria-hidden="true" />
      </button>
      <button
        v-if="authenticated"
        type="button"
        class="site-header__action"
        :disabled="mutating"
        aria-label="End admin session"
        title="End admin session"
        data-cuelume-hover="tick"
        data-cuelume-toggle="droplet"
        @click="logout()"
      >
        <i class="i-hugeicons:logout-03" aria-hidden="true" />
      </button>
      <div class="site-header__theme">
        <DarkToggle />
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  display: flex;
  align-items: center;
  gap: clamp(1rem, 2.5vw, 2rem);
  height: var(--site-header-height);
  padding-inline: clamp(1rem, 4vw, 4rem);
}

.site-header__brand {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.7rem;
  min-height: 2.75rem;
  color: inherit;
  font-size: 1.5rem;
  text-decoration: none;
}

.site-header__avatar {
  width: 1.2em;
  height: 1.2em;
  object-fit: cover;
}

.site-header__name {
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: -0.025em;
}

.site-header__nav {
  display: flex;
  align-items: center;
  gap: clamp(1rem, 2.5vw, 2rem);
  min-width: 0;
  margin-left: auto;
  padding: 0.25rem;
  overflow-x: auto;
}

.site-header__link {
  display: inline-flex;
  flex: none;
  align-items: center;
  min-height: 2.75rem;
  color: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  text-underline-offset: 0.4em;
  opacity: 0.6;
}

.site-header__link[aria-current='page'] {
  text-decoration: underline;
  opacity: 1;
}

.site-header__actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.25rem;
}

.site-header__action,
.site-header__theme {
  width: 2.75rem;
  height: 2.75rem;
}

.site-header__action {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 0.65rem;
  color: inherit;
  background: transparent;
  font-size: 1.25rem;
  cursor: pointer;
  opacity: 0.6;
}

.site-header__action:disabled {
  cursor: progress;
  opacity: 0.35;
}

.site-header__brand:focus-visible,
.site-header__link:focus-visible,
.site-header__action:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
  opacity: 1;
}

@media (hover: hover) and (pointer: fine) {
  .site-header__brand:hover,
  .site-header__link:hover,
  .site-header__action:hover:not(:disabled) {
    opacity: 1;
  }
}

@media (max-width: 639.9px) {
  .site-header {
    gap: 0.5rem;
  }

  .site-header__name {
    display: none;
  }

  .site-header__nav {
    gap: 0.875rem;
  }

  .site-header__link {
    font-size: 0.8125rem;
  }

  .site-header__actions {
    gap: 0;
  }
}
</style>
