<script setup lang="ts">
const { anchor } = defineProps<{ anchor: HTMLElement | null }>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const reducedMotion = usePreferredReducedMotion()
const documentVisibility = useDocumentVisibility()
const inView = shallowRef(true)

const palette = ['186 207 246', '218 231 255', '244 239 223', '255 215 174'].map((rgb) => ({
  tip: `rgb(${rgb})`,
  transparent: `rgb(${rgb} / 0)`,
  faint: `rgb(${rgb} / 0.30)`,
  bright: `rgb(${rgb} / 0.75)`,
}))
const roll = -0.26
const rollSin = Math.sin(roll)
const rollCos = Math.cos(roll)

// Stable positions keep the same trails in view while the card changes width.
let seed = 20
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}

function makeTrails() {
  return Array.from({ length: 760 }, () => {
    const radius = 0.07 + 1.14 * random() ** 0.8
    const inclination = 0.73 + (random() - 0.5) * 0.34
    const colorIndex = Math.floor(random() ** 1.45 * palette.length)

    return {
      radius,
      angle: random() * Math.PI * 2,
      height: (random() - 0.5) * radius * 0.14,
      sinInclination: Math.sin(inclination),
      cosInclination: Math.cos(inclination),
      length: 0.028 + 0.35 * random() ** 1.55,
      opacity: 0.32 + 0.66 * random() ** 1.25,
      size: 0.52 + 0.95 * random() ** 2,
      speed: (0.035 + 0.025 * random()) / (0.52 + radius),
      color: palette[colorIndex]!,
    }
  })
}

type Trail = ReturnType<typeof makeTrails>[number]

interface ProjectedPoint {
  x: number
  y: number
  scale: number
}

let context: CanvasRenderingContext2D | null = null
let scrim: CanvasGradient | null = null
let grain: CanvasPattern | null = null
let trails: Trail[] = []
let width = 0
let height = 0
let elapsed = 0

const head: ProjectedPoint = { x: 0, y: 0, scale: 1 }
const midpoint: ProjectedPoint = { x: 0, y: 0, scale: 1 }
const tail: ProjectedPoint = { x: 0, y: 0, scale: 1 }

function project(trail: Trail, angle: number, extent: number, point: ProjectedPoint) {
  const orbitX = Math.cos(angle) * trail.radius
  const orbitY = Math.sin(angle) * trail.radius
  // Rotate each orbit out of the screen plane, then project its depth through a shared camera.
  const y = orbitY * trail.cosInclination - trail.height * trail.sinInclination
  const depth = orbitY * trail.sinInclination + trail.height * trail.cosInclination
  const scale = 1 / (1 - depth * 0.43)

  point.x = (orbitX * rollCos - y * rollSin) * extent * scale
  point.y = (orbitX * rollSin + y * rollCos) * extent * scale
  point.scale = scale
}

function draw() {
  if (!canvas.value || !context || !scrim) return

  const canvasBounds = canvas.value.getBoundingClientRect()
  const anchorBounds = anchor?.getBoundingClientRect()
  const centerX = anchorBounds
    ? anchorBounds.left + anchorBounds.width / 2 - canvasBounds.left
    : width / 2
  const centerY = anchorBounds
    ? anchorBounds.top + anchorBounds.height / 2 - canvasBounds.top
    : height / 2
  const extent = Math.max(width * 0.64, height * 0.87)
  const margin = 4

  context.clearRect(0, 0, width, height)
  context.save()
  context.translate(centerX, centerY)

  for (const trail of trails) {
    const angle = trail.angle + elapsed * trail.speed
    project(trail, angle, extent, head)
    project(trail, angle - trail.length / 2, extent, midpoint)
    project(trail, angle - trail.length, extent, tail)

    // Fit a quadratic to the three projected points and cull off-canvas curves.
    const controlX = 2 * midpoint.x - (tail.x + head.x) / 2
    const controlY = 2 * midpoint.y - (tail.y + head.y) / 2
    if (
      Math.max(tail.x, controlX, head.x) < -centerX - margin ||
      Math.min(tail.x, controlX, head.x) > width - centerX + margin ||
      Math.max(tail.y, controlY, head.y) < -centerY - margin ||
      Math.min(tail.y, controlY, head.y) > height - centerY + margin
    ) {
      continue
    }

    paintTrail(context, trail, controlX, controlY)
  }

  context.restore()
  context.fillStyle = scrim
  context.fillRect(0, 0, width, height)

  if (grain) {
    context.fillStyle = grain
    context.fillRect(0, 0, width, height)
  }
}

function paintTrail(
  context: CanvasRenderingContext2D,
  trail: Trail,
  controlX: number,
  controlY: number,
) {
  const dx = head.x - tail.x
  const dy = head.y - tail.y
  const size = trail.size * head.scale
  const tailWidth = (size * 0.62) / Math.hypot(dx, dy)
  const normalX = -dy * tailWidth
  const normalY = dx * tailWidth
  const opacity = Math.min(1, trail.opacity * head.scale ** 1.6)

  const gradient = context.createLinearGradient(tail.x, tail.y, head.x, head.y)
  gradient.addColorStop(0, trail.color.transparent)
  gradient.addColorStop(0.45, trail.color.faint)
  gradient.addColorStop(0.83, trail.color.bright)
  gradient.addColorStop(1, trail.color.tip)

  context.globalAlpha = opacity
  context.fillStyle = gradient
  context.beginPath()
  context.moveTo(tail.x, tail.y)
  context.quadraticCurveTo(
    controlX + normalX / 2,
    controlY + normalY / 2,
    head.x + normalX,
    head.y + normalY,
  )
  context.lineTo(head.x - normalX, head.y - normalY)
  context.quadraticCurveTo(controlX - normalX / 2, controlY - normalY / 2, tail.x, tail.y)
  context.fill()

  context.fillStyle = trail.color.tip
  if (size > 1) {
    context.globalAlpha = opacity * 0.23
    context.beginPath()
    context.arc(head.x, head.y, size * 1.25, 0, Math.PI * 2)
    context.fill()
  }

  context.globalAlpha = opacity
  context.beginPath()
  context.arc(head.x, head.y, size * 0.57, 0, Math.PI * 2)
  context.fill()
}

function makeGrain(context: CanvasRenderingContext2D) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const texture = tile.getContext('2d')
  if (!texture) return null

  const pixels = texture.createImageData(tile.width, tile.height)
  for (let pixel = 0; pixel < pixels.data.length; pixel += 4) {
    const tone = random() < 0.5 ? 220 : 0
    pixels.data[pixel] = tone
    pixels.data[pixel + 1] = tone
    pixels.data[pixel + 2] = tone
    pixels.data[pixel + 3] = random() * 11
  }
  texture.putImageData(pixels, 0, 0)
  return context.createPattern(tile, 'repeat')
}

function resize(nextWidth: number, nextHeight: number) {
  if (!canvas.value || !context || !nextWidth || !nextHeight) return

  width = nextWidth
  height = nextHeight

  const density = Math.min(window.devicePixelRatio || 1, 1.75)
  canvas.value.width = Math.round(width * density)
  canvas.value.height = Math.round(height * density)
  context.setTransform(density, 0, 0, density, 0, 0)

  scrim = context.createLinearGradient(0, height * 0.43, 0, height)
  scrim.addColorStop(0, 'rgb(9 11 12 / 0)')
  scrim.addColorStop(0.68, 'rgb(9 11 12 / 0.24)')
  scrim.addColorStop(1, 'rgb(9 11 12 / 0.40)')
  draw()
}

const { pause, resume } = useRafFn(
  ({ delta }) => {
    elapsed += Math.min(delta, 100) / 1000
    draw()
  },
  { immediate: false, fpsLimit: 30 },
)

useResizeObserver(canvas, ([entry]) => {
  if (entry) resize(entry.contentRect.width, entry.contentRect.height)
})

useResizeObserver(() => anchor, draw)

useIntersectionObserver(canvas, ([entry]) => {
  inView.value = entry?.isIntersecting ?? false
})

onMounted(() => {
  if (!canvas.value) return
  context = canvas.value.getContext('2d')
  if (!context) return
  trails = makeTrails()
  grain = makeGrain(context)
  resize(canvas.value.clientWidth, canvas.value.clientHeight)

  watchEffect(() => {
    if (
      context &&
      inView.value &&
      documentVisibility.value === 'visible' &&
      reducedMotion.value !== 'reduce'
    ) {
      resume()
    } else {
      pause()
    }
  })
})
</script>

<template>
  <canvas ref="canvas" class="home-trails" aria-hidden="true" />
</template>

<style scoped>
.home-trails {
  position: absolute;
  z-index: -1;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
