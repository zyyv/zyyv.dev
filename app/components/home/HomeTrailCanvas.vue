<script setup lang="ts">
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const reducedMotion = usePreferredReducedMotion()
const documentVisibility = useDocumentVisibility()
const inView = shallowRef(true)

const palette = ['#b2c4dc', '#d2bd95', '#83afa6', '#d6d1c7'] as const
const fullTurn = Math.PI * 2

// Stable positions keep the same trails in view while the card changes width.
let seed = 20
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}

const trails = Array.from({ length: 880 }, () => ({
  radius: 0.045 + 1.12 * random() ** 0.7,
  angle: random() * fullTurn,
  length: 0.035 + 0.39 * random() ** 1.25,
  opacity: 0.21 + 0.68 * random(),
  width: 0.58 + 1.1 * random() ** 1.6,
  speed: 0.01 + 0.014 * random(),
  color: palette[Math.floor(random() * palette.length)] ?? palette[0],
}))

let context: CanvasRenderingContext2D | null = null
let scrim: CanvasGradient | null = null
let grain: CanvasPattern | null = null
let width = 0
let height = 0
let elapsed = 0

function draw() {
  if (!context || !scrim) return

  const portrait = Math.min(1, Math.max(0, (760 - width) / 300))
  const centerX = width * (0.71 - portrait * 0.07)
  const centerY = height * (0.49 - portrait * 0.11)
  const extent = Math.max(width * 0.72, height * 0.78)
  const tilt = -0.19

  context.clearRect(0, 0, width, height)
  for (const trail of trails) {
    const radius = trail.radius * extent
    const verticalRadius = radius * 0.78
    const start = trail.angle + elapsed * trail.speed
    const tip = start + trail.length
    const middle = start + trail.length * 0.65

    context.strokeStyle = trail.color
    context.lineWidth = trail.width

    context.globalAlpha = trail.opacity * 0.48
    context.beginPath()
    context.ellipse(centerX, centerY, radius, verticalRadius, tilt, start, middle)
    context.stroke()

    context.globalAlpha = trail.opacity
    context.beginPath()
    context.ellipse(centerX, centerY, radius, verticalRadius, tilt, middle, tip)
    context.stroke()
  }

  context.globalAlpha = 1
  context.fillStyle = scrim
  context.fillRect(0, 0, width, height)

  if (grain) {
    context.fillStyle = grain
    context.fillRect(0, 0, width, height)
  }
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
  context.lineCap = 'round'

  scrim = context.createLinearGradient(0, height * 0.43, 0, height)
  scrim.addColorStop(0, 'rgb(9 11 12 / 0)')
  scrim.addColorStop(0.73, 'rgb(9 11 12 / 0.64)')
  scrim.addColorStop(1, 'rgb(9 11 12 / 0.92)')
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

useIntersectionObserver(canvas, ([entry]) => {
  inView.value = entry?.isIntersecting ?? false
})

onMounted(() => {
  if (!canvas.value) return
  context = canvas.value.getContext('2d')
  if (!context) return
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
