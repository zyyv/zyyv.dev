<script setup lang="ts">
const { mode, togglePhotosView } = usePhotosViewMode()

const icons = {
  waterfall: 'i-hugeicons:image-03',
  ripplable: 'i-hugeicons:ai-magic',
  map: 'i-hugeicons:globe-02',
} satisfies Record<PhotosViewMode, string>

const viewLabels = {
  waterfall: 'Switch photos to waterfall view',
  ripplable: 'Switch photos to Ripplable view',
  map: 'Switch photos to map view',
} satisfies Record<PhotosViewMode, string>

const label = computed(() => viewLabels[getNextPhotosViewMode(mode.value)])
</script>

<template>
  <button
    type="button"
    class="photo-header-action"
    :aria-label="label"
    :title="label"
    data-cuelume-hover="tick"
    data-cuelume-toggle="toggle"
    @click="togglePhotosView"
  >
    <i :class="icons[mode]" aria-hidden="true" />
  </button>
</template>

<style scoped>
.photo-header-action {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center start;
  padding: 0;
  padding-inline-start: 0.125rem;
  border: 0;
  color: inherit;
  background: transparent;
  cursor: pointer;
  opacity: 0.75;
}

.photo-header-action > i {
  width: 0.875rem;
  height: 0.875rem;
}

@media (hover: hover) and (pointer: fine) {
  .photo-header-action:hover {
    opacity: 1;
  }
}
</style>
