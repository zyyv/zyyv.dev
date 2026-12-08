<script setup lang="ts">
import type { UseItem } from '~/types/use'

defineProps<{ image: NonNullable<UseItem['image']> }>()
</script>

<template>
  <span class="device-thumbnail" aria-hidden="true">
    <img
      :src="image.src"
      :width="image.width"
      :height="image.height"
      :style="{ maskImage: image.maskSrc && `url('${image.maskSrc}')` }"
      alt=""
      decoding="async"
    />
  </span>
</template>

<style scoped>
.device-thumbnail {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  place-items: center;
}

.device-thumbnail img {
  display: block;
  width: auto;
  height: auto;
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  max-height: 100%;
  mask-mode: alpha;
  mask-size: 100% 100%;
  mask-repeat: no-repeat;
}
</style>
