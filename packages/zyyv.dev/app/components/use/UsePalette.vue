<script setup lang="ts">
import { play } from 'cuelume'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import type { UseSwatch } from '~/types/use'

defineProps<{ swatches: UseSwatch[] }>()

const feedback = shallowRef('')
const reset = useTimeoutFn(
  () => {
    feedback.value = ''
  },
  2200,
  { immediate: false },
)

async function copyColor(hex: string) {
  try {
    await navigator.clipboard.writeText(hex)
    feedback.value = `已复制 ${hex}`
    play('success')
  } catch {
    feedback.value = `复制失败，可手动选取 ${hex}`
    play('error')
  }
  reset.start()
}
</script>

<template>
  <ul class="use-palette">
    <MotionRevealGroup
      v-for="(swatch, index) in swatches"
      :key="swatch.name"
      as="li"
      :delay="Math.min(index, 5) * 0.08"
    >
      <button
        type="button"
        class="use-palette__chip"
        :aria-label="`复制${swatch.name} ${swatch.hex}`"
        data-motion-reveal
        @click="copyColor(swatch.hex)"
      >
        <span class="use-palette__sample" :style="{ backgroundColor: swatch.hex }" />
        <strong>{{ swatch.name }}</strong>
        <span class="use-palette__hex">{{ swatch.hex }}</span>
      </button>
    </MotionRevealGroup>
  </ul>
  <p class="use-palette__feedback" role="status">{{ feedback }}</p>
</template>

<style scoped>
.use-palette {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(7.5rem, 100%), 1fr));
  gap: 1.1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.use-palette__chip {
  display: grid;
  gap: 0.3rem;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.use-palette__sample {
  aspect-ratio: 5 / 4;
  margin-block-end: 0.35rem;
  border-radius: 0.25rem;
  transition: filter 180ms ease;
}

.use-palette__chip strong {
  font-size: 0.9rem;
  font-weight: 600;
}

.use-palette__hex,
.use-palette__feedback {
  color: var(--use-muted);
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
}

.use-palette__feedback {
  min-height: 1.5em;
  margin: 1.15rem 0 0;
}

@media (hover: hover) and (pointer: fine) {
  .use-palette__chip:hover .use-palette__sample {
    filter: brightness(1.12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .use-palette__sample {
    transition: none;
  }
}
</style>
