<script setup lang="ts">
import { animate, motion, useReducedMotion } from 'motion-v'
import { useTemplateRef, watchEffect } from 'vue'

defineProps<{
  message: string
  compact?: boolean
}>()

defineEmits<{ retry: [] }>()

const reducedMotion = useReducedMotion()
const satellite = useTemplateRef<SVGCircleElement>('satellite')

watchEffect((onCleanup) => {
  const dot = satellite.value
  if (!dot) return

  const position = (angle: number) => {
    const x = 68 * Math.cos(angle)
    const y = 15 * Math.sin(angle)
    dot.setAttribute('cx', String(90 + x))
    dot.setAttribute('cy', String(52 + y))
    // Hide the far side of the orbit behind the planet.
    dot.setAttribute(
      'opacity',
      String(y < 0 ? Math.min(1, Math.max(0, (Math.abs(x) - 27) / 9)) : 1),
    )
  }

  const start = Math.PI / 4
  position(start)
  if (reducedMotion.value) return
  const orbit = animate(start, start + 2 * Math.PI, {
    duration: 12,
    ease: 'linear',
    repeat: Infinity,
    onUpdate: position,
  })
  onCleanup(() => orbit.stop())
})
</script>

<template>
  <div
    class="flex items-center justify-center px-4 text-center select-none"
    :class="compact ? 'flex-wrap gap-x-4 gap-y-2 py-5' : 'flex-col gap-1'"
  >
    <div data-motion-reveal aria-hidden="true" :class="{ 'mb-4': !compact }">
      <svg
        viewBox="0 0 180 104"
        class="block text-$site-loading-ink"
        :class="compact ? 'w-16' : 'w-44 max-h-[24dvh]'"
        fill="none"
        stroke="currentColor"
        :stroke-width="compact ? 2.5 : 1.5"
        stroke-linecap="round"
      >
        <motion.g
          :animate="reducedMotion ? { y: 0 } : { y: [0, -3, 0, 3, 0] }"
          :transition="
            reducedMotion ? { duration: 0 } : { duration: 8, repeat: Infinity, ease: 'easeInOut' }
          "
        >
          <g transform="rotate(-22 90 52)">
            <path d="M22 52a68 15 0 0 1 36-13M122 39a68 15 0 0 1 36 13" stroke-dasharray="2 5" />
            <circle cx="90" cy="52" r="34" fill="currentColor" fill-opacity=".09" />
            <path d="M63 40q9-18 29-16M113 70l-9 8M104 71l-11 10M95 72l-10 9" opacity=".45" />
            <path d="M22 52a68 15 0 0 0 136 0" />
            <circle
              ref="satellite"
              cx="138"
              cy="62.6"
              r="5"
              class="fill-$site-loading-accent"
              stroke="none"
            />
          </g>
        </motion.g>
        <path d="M34 22v10m-5-5h10m103 46v6m-3-3h6" />
        <circle cx="49" cy="13" r="1" />
        <circle cx="157" cy="59" r="1" />
      </svg>
    </div>
    <p
      data-motion-reveal
      role="alert"
      class="m-0 text-balance leading-relaxed op-72"
      :class="compact ? 'text-sm' : 'text-[0.95rem] tracking-[-0.01em]'"
    >
      {{ message }}
    </p>
    <button
      data-motion-reveal
      type="button"
      class="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 border-0 bg-transparent px-3 py-0 text-[0.825rem] font-medium color-inherit underline-offset-4 @hover:underline"
      @click="$emit('retry')"
    >
      <svg
        aria-hidden="true"
        class="text-$site-loading-accent"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M20 5v6h-6M20 11a8 8 0 1 0-2 6" />
      </svg>
      Try again
    </button>
  </div>
</template>
