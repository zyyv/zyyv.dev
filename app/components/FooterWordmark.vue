<script setup lang="ts">
import { motion, useReducedMotion, useSpring } from 'motion-v'

const props = defineProps<{ text: string; pointerTarget?: HTMLElement | null }>()

const fontSize = 160
const padding = 4
const label = computed(() => props.text.trim().replace(/\s+/g, ' '))
const svg = useTemplateRef<SVGSVGElement>('svg')
const glyphs = useTemplateRef<SVGTextElement>('glyphs')
const id = useId()
const textId = `${id}-text`
const gradientId = `${id}-gradient`
const maskId = `${id}-mask`
const measuredBounds = shallowRef<{ x: number; y: number; width: number; height: number }>()
const bounds = computed(() => {
  if (measuredBounds.value) return measuredBounds.value

  const width = Math.max(1, [...label.value].length) * fontSize * 0.6
  return { x: -width / 2, y: -fontSize * 0.73, width, height: fontSize * 0.76 }
})
const viewBox = computed(() => {
  const { x, y, width, height } = bounds.value
  return `${x} ${y} ${width} ${height}`
})

// Measure the visible ink so the SVG fits the wordmark without font line-height padding.
function measureText() {
  if (!glyphs.value) return

  const context = document.createElement('canvas').getContext('2d')
  if (!context) return

  const { fontSize, fontWeight, fontFamily } = getComputedStyle(glyphs.value)
  context.font = `${fontWeight} ${fontSize} ${fontFamily}`
  context.textAlign = 'center'

  const {
    actualBoundingBoxLeft: left,
    actualBoundingBoxRight: right,
    actualBoundingBoxAscent: ascent,
    actualBoundingBoxDescent: descent,
  } = context.measureText(label.value)
  measuredBounds.value = {
    x: -left - padding,
    y: -ascent - padding,
    width: left + right + padding * 2,
    height: ascent + descent + padding * 2,
  }
}

watch([glyphs, label], measureText, { flush: 'post' })
onMounted(() => {
  useEventListener(document.fonts, 'loadingdone', measureText)
})

const finePointer = useMediaQuery('(any-hover: hover) and (any-pointer: fine)')
const reducedMotion = useReducedMotion()
const active = shallowRef(false)
const spring = { stiffness: 440, damping: 42, mass: 0.65 }
const spotX = useSpring(0, spring)
const spotY = useSpring(0, spring)

function moveSpot(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !finePointer.value || reducedMotion.value) return

  const matrix = svg.value?.getScreenCTM()
  if (!matrix) return

  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  if (active.value) {
    spotX.set(point.x)
    spotY.set(point.y)
  } else {
    spotX.jump(point.x)
    spotY.jump(point.y)
    active.value = true
  }
}

const pointerTarget = computed(() => props.pointerTarget ?? svg.value)
useEventListener(pointerTarget, ['pointerenter', 'pointermove'], moveSpot)
useEventListener(pointerTarget, ['pointerleave', 'pointercancel'], () => {
  active.value = false
})
</script>

<template>
  <svg
    v-if="label"
    ref="svg"
    class="footer-wordmark"
    :viewBox="viewBox"
    role="img"
    :aria-label="label"
  >
    <defs>
      <text
        :id="textId"
        ref="glyphs"
        class="footer-wordmark__text"
        :font-size="fontSize"
        text-anchor="middle"
        vector-effect="non-scaling-stroke"
      >
        {{ label }}
      </text>
      <radialGradient :id="gradientId">
        <stop offset="20%" stop-color="white" />
        <stop offset="100%" stop-color="white" stop-opacity="0" />
      </radialGradient>
      <mask :id="maskId" maskUnits="userSpaceOnUse" v-bind="bounds">
        <motion.circle
          :style="{ cx: spotX, cy: spotY }"
          :r="bounds.height * 0.57"
          :fill="`url(#${gradientId})`"
          stroke="none"
        />
      </mask>
    </defs>

    <use :href="`#${textId}`" opacity="0.28" />
    <motion.g
      class="footer-wordmark__highlight"
      :initial="false"
      :animate="{ opacity: active && finePointer && !reducedMotion ? 1 : 0 }"
      :transition="{ duration: active ? 0.18 : 0.45, ease: 'easeOut' }"
    >
      <g :mask="`url(#${maskId})`">
        <use :href="`#${textId}`" stroke-width="2.75" opacity="0.24" />
        <use :href="`#${textId}`" stroke-width="1.5" opacity="0.48" />
        <use :href="`#${textId}`" stroke-width="0.8" opacity="0.9" />
      </g>
    </motion.g>
  </svg>
</template>

<style scoped>
.footer-wordmark {
  display: block;
  width: 100%;
  height: auto;
  max-height: 28rem;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  user-select: none;
}

.footer-wordmark__text {
  font-family: 'DM Sans', sans-serif;
  font-weight: 850;
}

.footer-wordmark__highlight {
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .footer-wordmark__highlight {
    display: none;
  }
}
</style>
