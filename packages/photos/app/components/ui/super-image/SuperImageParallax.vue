<script setup lang="ts">
import { useElementHover, useMediaQuery } from '@vueuse/core'
import { useReducedMotion } from 'motion-v'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

const props = defineProps<{ src: string; releaseOnLeave: boolean }>()

const canHover = useMediaQuery('(hover: hover) and (pointer: fine)')
const reducedMotion = useReducedMotion()
const enabled = computed(
  () =>
    import.meta.client &&
    canHover.value &&
    !reducedMotion.value &&
    window.isSecureContext &&
    !!navigator.gpu &&
    'Suspending' in WebAssembly,
)

const surface = useTemplateRef<HTMLElement>('surface')
const hovering = useElementHover(surface, { delayEnter: 150, delayLeave: 260 })
const registered = shallowRef(false)

const renderer = useTemplateRef<HTMLElement>('renderer')
let pointer: PointerEvent | undefined

function trackPointer(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  pointer = event
  if (event.type === 'pointerenter' && renderer.value?.dataset.state === 'ready') focusOnReady()
}

// The renderer only listens for pointermove and can mount after the pointer stops.
function focusOnReady() {
  if (!pointer || !surface.value?.matches(':hover')) return
  const { clientX, clientY, pointerType } = pointer
  renderer.value?.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY, pointerType }))
}

// Keep the detail view swaying at rest. Only allocate a renderer for the hovered card.
const active = computed(() => enabled.value && (!props.releaseOnLeave || hovering.value))
watch(
  active,
  async (show) => {
    if (!show || registered.value) return
    try {
      await import('img-auto-parallax/define')
      registered.value = true
    } catch {
      // Leave the native photo visible when the renderer cannot load.
    }
  },
  { immediate: true },
)
</script>

<template>
  <span
    v-if="enabled"
    ref="surface"
    class="parallax-surface pointer-events-auto"
    @pointerenter="trackPointer"
    @pointermove="trackPointer"
    @pointerleave="pointer = undefined"
  >
    <img-auto-parallax
      v-if="registered && active"
      ref="renderer"
      class="parallax"
      :src="src"
      alt=""
      model="depth-anything"
      idle="sway"
      smoothing="300"
      focus-blur="0.4"
      focus-blur-on="hover"
      cache-depth-map="session"
      @parallax-ready="focusOnReady"
    />
  </span>
</template>

<style scoped>
.parallax-surface,
.parallax {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: inherit;
  object-position: inherit;
}

.parallax {
  opacity: 0;
  transition: opacity 260ms ease;
}

.parallax[data-state='ready'] {
  opacity: 1;
}
</style>
