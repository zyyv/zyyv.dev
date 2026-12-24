<script setup lang="ts">
import { useElementHover, useMediaQuery } from '@vueuse/core'
import { useReducedMotion } from 'motion-v'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

defineProps<{ src: string; releaseOnLeave: boolean }>()

const canHover = useMediaQuery('(hover: hover) and (pointer: fine)')
const reducedMotion = useReducedMotion()
const enabled = computed(
  () =>
    import.meta.client &&
    canHover.value &&
    !reducedMotion.value &&
    window.isSecureContext &&
    'gpu' in navigator &&
    'Suspending' in WebAssembly,
)

const surface = useTemplateRef<HTMLElement>('surface')
const hovering = useElementHover(surface, { delayEnter: 450, delayLeave: 260 })
const registered = shallowRef(false)

// Keep the detail renderer warm, but release GPU resources for inactive gallery cards.
watch(hovering, async (over) => {
  if (!over || !enabled.value || registered.value) return
  try {
    await import('img-auto-parallax/define')
    registered.value = true
  } catch {
    // The native image remains visible if the optional chunk cannot load.
  }
})
</script>

<template>
  <span v-if="enabled" ref="surface" class="pointer-events-auto">
    <img-auto-parallax
      v-if="registered && (!releaseOnLeave || hovering)"
      class="parallax"
      :src="src"
      alt=""
      model="fastdepth"
      trigger="hover"
      strength="0"
      focus-blur="0.5"
      focus-blur-on="hover"
      cache-depth-map="session"
    />
  </span>
</template>

<style scoped>
.parallax {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: inherit;
  object-position: inherit;
  opacity: 0;
  transition: opacity 260ms ease;
}

.parallax[data-state='ready'] {
  opacity: 1;
}
</style>
