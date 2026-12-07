<script setup lang="ts">
const route = useRoute()
const { authenticated, mutating, logout } = useAdminSession()

const { mode: photosViewMode, togglePhotosView } = usePhotosViewMode()
const nextPhotosMode = computed(() => getNextPhotosViewMode(photosViewMode.value))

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
  <button
    v-if="isGalleryRoute"
    type="button"
    class="photo-header-action"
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
    class="photo-header-action"
    :disabled="mutating"
    aria-label="End admin session"
    title="End admin session"
    data-cuelume-hover="tick"
    data-cuelume-toggle="droplet"
    @click="logout()"
  >
    <i class="i-hugeicons:logout-03" aria-hidden="true" />
  </button>
</template>

<style scoped>
.photo-header-action {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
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

.photo-header-action:disabled {
  cursor: progress;
  opacity: 0.35;
}

@media (hover: hover) and (pointer: fine) {
  .photo-header-action:hover:not(:disabled) {
    opacity: 1;
  }
}
</style>
