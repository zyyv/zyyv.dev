<script setup lang="ts">
import { useReducedMotion } from 'motion-v'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

const { design } = defineProps<{
  design: 'terra' | 'ember' | 'glacia' | 'compact'
}>()

const reducedMotion = useReducedMotion()
const canvas = useTemplateRef('canvas')

const palettes = {
  terra: {
    rgb: [96, 140, 196],
    light: [222, 236, 252],
    land: [118, 178, 128],
    storm: [201, 123, 69],
    spin: 0.24,
  },
  ember: {
    rgb: [201, 123, 69],
    light: [249, 227, 198],
    land: [232, 176, 116],
    storm: [178, 74, 44],
    spin: 0.34,
  },
  glacia: {
    rgb: [111, 169, 184],
    light: [238, 249, 249],
    land: [168, 216, 226],
    storm: [94, 140, 158],
    spin: 0.16,
  },
} as const

type PlanetDesign = keyof typeof palettes

function planetOf(design: string): PlanetDesign {
  return design === 'compact' ? 'terra' : (design as PlanetDesign)
}

function seeded(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

interface SpherePoint {
  x: number
  y: number
  z: number
  size: number
  phase: number
  kind: 'base' | 'light' | 'land' | 'storm'
}

function spherePoints(count: number, seed: number, planet: PlanetDesign): SpherePoint[] {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - (index / (count - 1)) * 2
    const radius = Math.sqrt(1 - y * y)
    const theta = golden * index
    const n = index + 1 + seed * 101
    const x = Math.cos(theta) * radius
    const z = Math.sin(theta) * radius

    let kind: SpherePoint['kind'] = 'base'
    let size = 0.7 + seeded(n) * 0.9

    if (planet === 'terra') {
      const continent =
        Math.sin(x * 3.2 + seed) + Math.sin(y * 4.1 + seed * 2) + Math.sin(z * 2.7 - seed)
      if (continent > 1.15) kind = 'land'
      else if (Math.abs(y) > 0.88) kind = 'light'
      else if (seeded(n * 7) > 0.92) kind = 'light'
      if (kind === 'land') size *= 1.25
    } else if (planet === 'ember') {
      const band = Math.floor(((y + 1) / 2) * 9)
      if (band % 2 === 0) kind = 'light'
      const stormDx = x - 0.45
      const stormDy = y + 0.3
      const stormDz = z - 0.6
      if (stormDx * stormDx + stormDy * stormDy * 2.4 + stormDz * stormDz < 0.16) {
        kind = 'storm'
        size *= 1.3
      }
      size *= 0.85 + 0.3 * Math.abs(Math.sin(y * 9))
    } else {
      const lattice = Math.sin(theta * 3) * Math.sin(y * 12)
      if (lattice > 0.55) kind = 'light'
      else if (seeded(n * 7) > 0.88) kind = 'land'
      size *= 0.65 + seeded(n * 13) * 0.75
    }

    return { x, y, z, size, phase: seeded(n * 3) * Math.PI * 2, kind }
  })
}

interface OrbitPoint {
  angle: number
  radius: number
  size: number
  speed: number
  phase: number
  accent: boolean
}

function orbitPoints(count: number, seed: number): OrbitPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1 + seed * 101
    return {
      angle: seeded(n) * Math.PI * 2,
      radius: 1.45 + seeded(n * 3) * 0.75,
      size: 0.8 + seeded(n * 7) * 1.5,
      speed: 0.1 + seeded(n * 5) * 0.16,
      phase: seeded(n * 11) * Math.PI * 2,
      accent: index % 6 === 0,
    }
  })
}

interface RingPoint {
  angle: number
  radius: number
  size: number
  phase: number
}

function ringPoints(count: number, seed: number): RingPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1 + seed * 101
    return {
      angle: seeded(n) * Math.PI * 2,
      radius: 1.5 + seeded(n * 3) * 0.45,
      size: 0.6 + seeded(n * 7) * 1.1,
      phase: seeded(n * 11) * Math.PI * 2,
    }
  })
}

const rgba = (rgb: readonly number[], alpha: number) =>
  `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`

interface ScatterState {
  ox: number
  oy: number
  vx: number
  vy: number
  tx: number
  ty: number
  next: number
}

function scatterState(): ScatterState {
  return { ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0, next: 0 }
}

let stop: (() => void) | undefined

function mount() {
  stop?.()
  const element = canvas.value
  if (!element) return
  const ctx = element.getContext('2d')
  if (!ctx) return

  const compact = design === 'compact'
  const planet = planetOf(design)
  const seed = planet === 'ember' ? 2 : planet === 'glacia' ? 3 : 1
  const sphere = compact ? [] : spherePoints(620, seed, planet)
  const orbit = compact ? [] : orbitPoints(130, seed + 9)
  const ring = design === 'glacia' ? ringPoints(110, seed + 17) : []
  const satellites = compact
    ? Array.from({ length: 3 }, (_, index) => {
        const n = index + 1 + seed * 101
        return {
          x: 0.2 + seeded(n) * 0.6,
          y: 0.2 + seeded(n * 3) * 0.6,
          heading: seeded(n * 7) * Math.PI * 2,
          speed: 1.5 + seeded(n * 5) * 0.9,
          turnFreq: 0.7 + seeded(n * 11) * 1.2,
          turnAmp: 0.8 + seeded(n * 13) * 1.2,
          color: index,
          trail: [] as { x: number; y: number }[],
        }
      })
    : []

  const baseTilt = 0.42
  const ringTilt = -0.3
  const cosRing = Math.cos(ringTilt)
  const sinRing = Math.sin(ringTilt)
  const ringSquash = 0.32

  const sphereScatter = sphere.map(scatterState)
  const orbitScatter = orbit.map(scatterState)
  const ringScatter = ring.map(scatterState)

  let width = 0
  let height = 0
  let raf = 0
  let disposed = false
  let hovered = false
  let pointerX = 0
  let pointerY = 0
  let lastTime = 0
  let dragging = false
  let lastDragX = 0
  let lastDragY = 0
  let viewYaw = 0
  let viewPitch = 0
  let yawVelocity = 0
  let pitchVelocity = 0

  function onPointerEnter(event: PointerEvent) {
    hovered = true
    const rect = element!.getBoundingClientRect()
    pointerX = event.clientX - rect.left
    pointerY = event.clientY - rect.top
  }

  function onPointerMove(event: PointerEvent) {
    const rect = element!.getBoundingClientRect()
    pointerX = event.clientX - rect.left
    pointerY = event.clientY - rect.top
    if (!dragging) return
    const dx = event.clientX - lastDragX
    const dy = event.clientY - lastDragY
    lastDragX = event.clientX
    lastDragY = event.clientY
    viewYaw += dx * 0.006
    viewPitch = Math.max(-1.1, Math.min(1.1, viewPitch + dy * 0.005))
    yawVelocity = dx * 0.0004
    pitchVelocity = dy * 0.00032
  }

  function onPointerDown(event: PointerEvent) {
    dragging = true
    lastDragX = event.clientX
    lastDragY = event.clientY
    yawVelocity = 0
    pitchVelocity = 0
    element!.setPointerCapture(event.pointerId)
  }

  function onPointerUp(event: PointerEvent) {
    dragging = false
    if (element!.hasPointerCapture(event.pointerId)) {
      element!.releasePointerCapture(event.pointerId)
    }
  }

  function onPointerLeave() {
    hovered = false
  }

  const interactive = !reducedMotion.value && !compact
  if (interactive) {
    element.addEventListener('pointerenter', onPointerEnter)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerleave', onPointerLeave)
    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointerup', onPointerUp)
    element.addEventListener('pointercancel', onPointerUp)
  }

  function stepScatter(
    states: ScatterState[],
    baseX: number[],
    baseY: number[],
    t: number,
    dt: number,
    R: number,
    indexSeed: number,
  ) {
    for (let i = 0; i < states.length; i++) {
      const s = states[i]
      if (hovered) {
        if (t >= s.next) {
          const n = i + 1 + indexSeed * 53
          const angle = seeded(n * 3 + Math.floor(t * 2)) * Math.PI * 2
          const distance = R * (0.35 + seeded(n * 7 + Math.floor(t)) * 1.15)
          s.tx = Math.cos(angle) * distance
          s.ty = Math.sin(angle) * distance
          s.next = t + 1.1 + seeded(n * 11) * 1.5
        }
        const dx = baseX[i] + s.ox - pointerX
        const dy = baseY[i] + s.oy - pointerY
        const dist = Math.hypot(dx, dy) || 1
        const push = Math.max(0, 1 - dist / (R * 2.2)) * R * 1.8
        s.vx += ((s.tx - s.ox) * 2.2 + (dx / dist) * push) * dt
        s.vy += ((s.ty - s.oy) * 2.2 + (dy / dist) * push) * dt
      } else {
        s.vx += -s.ox * 10 * dt
        s.vy += -s.oy * 10 * dt
      }
      const damping = Math.exp(-(hovered ? 2.6 : 5) * dt)
      s.vx *= damping
      s.vy *= damping
      s.ox += s.vx * dt
      s.oy += s.vy * dt
    }
  }

  function resize() {
    const rect = element!.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = rect.width
    height = rect.height
    element!.width = Math.round(width * dpr)
    element!.height = Math.round(height * dpr)
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function cssColor(name: string, fallback: readonly number[]): readonly number[] {
    const value = getComputedStyle(element!).getPropertyValue(name).trim()
    const match = /^#([0-9a-f]{6})$/i.exec(value)
    if (!match) return fallback
    const hex = Number.parseInt(match[1], 16)
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
  }

  function drawCompact(
    t: number,
    dt: number,
    cx: number,
    cy: number,
    unit: number,
    palette: (typeof palettes)[PlanetDesign],
    boost: number,
    accent: readonly number[],
  ) {
    const colors = [palette.light, palette.rgb, accent]
    const headR = unit * 0.11
    const margin = headR + unit * 0.04
    const trailMax = 30

    const glow = ctx!.createRadialGradient(cx, cy, 0, cx, cy, unit)
    glow.addColorStop(0, rgba(palette.rgb, 0.1 * boost))
    glow.addColorStop(1, rgba(palette.rgb, 0))
    ctx!.fillStyle = glow
    ctx!.fillRect(0, 0, unit * 2, unit * 2)

    for (const sat of satellites) {
      sat.heading += Math.sin(t * sat.turnFreq + sat.color * 2.1) * sat.turnAmp * dt
      const velocity = unit * sat.speed
      sat.x += (Math.cos(sat.heading) * velocity * dt) / (unit * 2)
      sat.y += (Math.sin(sat.heading) * velocity * dt) / (unit * 2)

      const min = margin / (unit * 2)
      const max = 1 - min
      if (sat.x < min) {
        sat.x = min + (min - sat.x)
        sat.heading = Math.PI - sat.heading
      } else if (sat.x > max) {
        sat.x = max - (sat.x - max)
        sat.heading = Math.PI - sat.heading
      }
      if (sat.y < min) {
        sat.y = min + (min - sat.y)
        sat.heading = -sat.heading
      } else if (sat.y > max) {
        sat.y = max - (sat.y - max)
        sat.heading = -sat.heading
      }
      sat.x = Math.max(min, Math.min(max, sat.x))
      sat.y = Math.max(min, Math.min(max, sat.y))

      const px = sat.x * unit * 2
      const py = sat.y * unit * 2
      sat.trail.push({ x: px, y: py })
      if (sat.trail.length > trailMax) sat.trail.shift()

      const color = colors[sat.color]
      ctx!.lineCap = 'round'
      for (let step = 0; step < sat.trail.length - 1; step++) {
        const fade = (step + 1) / sat.trail.length
        ctx!.beginPath()
        ctx!.moveTo(sat.trail[step].x, sat.trail[step].y)
        ctx!.lineTo(sat.trail[step + 1].x, sat.trail[step + 1].y)
        ctx!.strokeStyle = rgba(color, 0.75 * fade * fade * boost)
        ctx!.lineWidth = Math.max(0.5, unit * 0.22 * fade)
        ctx!.stroke()
      }

      const halo = ctx!.createRadialGradient(px, py, 0, px, py, unit * 0.3)
      halo.addColorStop(0, rgba(color, 0.4 * boost))
      halo.addColorStop(1, rgba(color, 0))
      ctx!.fillStyle = halo
      ctx!.fillRect(px - unit * 0.3, py - unit * 0.3, unit * 0.6, unit * 0.6)

      ctx!.beginPath()
      ctx!.arc(px, py, headR, 0, Math.PI * 2)
      ctx!.fillStyle = rgba(color, Math.min(1, 0.95 * boost))
      ctx!.fill()
    }
  }

  function draw(time: number) {
    if (!width || !height) return
    const t = time / 1000
    const dt = Math.min(Math.max(t - lastTime, 0), 0.05)
    lastTime = t
    const cx = width / 2
    const cy = height / 2
    const unit = Math.min(width, height) / 2
    const R = unit * 0.38
    const particleScale = unit / 150
    const palette = palettes[planet]
    const isDark = document.documentElement.classList.contains('dark')
    const boost = isDark ? 1.3 : 1
    const accent = cssColor('--site-loading-accent', [156, 78, 56])

    if (!dragging) {
      const frames = dt * 60
      viewYaw += yawVelocity * frames
      viewPitch = Math.max(-1.1, Math.min(1.1, viewPitch + pitchVelocity * frames))
      const inertia = Math.exp(-3.2 * dt)
      yawVelocity *= inertia
      pitchVelocity *= inertia
      const settle = 1 - Math.exp(-0.55 * dt)
      viewYaw *= 1 - settle
      viewPitch *= 1 - settle
    }

    const tilt = baseTilt + viewPitch
    const cosTilt = Math.cos(tilt)
    const sinTilt = Math.sin(tilt)
    const spin = t * palette.spin + viewYaw
    const cosSpin = Math.cos(spin)
    const sinSpin = Math.sin(spin)

    ctx!.clearRect(0, 0, width, height)

    if (compact) {
      drawCompact(t, dt, cx, cy, unit, palette, boost, accent)
      return
    }

    const glow = ctx!.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 2.4)
    glow.addColorStop(0, rgba(palette.rgb, 0.1 * boost))
    glow.addColorStop(1, rgba(palette.rgb, 0))
    ctx!.fillStyle = glow
    ctx!.fillRect(0, 0, width, height)

    const orbitX: number[] = []
    const orbitY: number[] = []
    for (const point of orbit) {
      const angle = point.angle + t * point.speed
      orbitX.push(cx + Math.cos(angle) * point.radius * R)
      orbitY.push(cy + Math.sin(angle) * point.radius * R * cosTilt)
    }
    stepScatter(orbitScatter, orbitX, orbitY, t, dt, R, 9)

    for (let i = 0; i < orbit.length; i++) {
      const point = orbit[i]
      const s = orbitScatter[i]
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.9 + point.phase))
      const alpha = Math.min(0.85, (0.2 + twinkle * 0.5) * boost)
      ctx!.beginPath()
      ctx!.arc(orbitX[i] + s.ox, orbitY[i] + s.oy, point.size * particleScale, 0, Math.PI * 2)
      ctx!.fillStyle = point.accent ? rgba(accent, alpha) : rgba(palette.rgb, alpha)
      ctx!.fill()
    }

    const ringX: number[] = []
    const ringY: number[] = []
    const ringFront: boolean[] = []
    for (const point of ring) {
      const angle = point.angle + t * 0.12
      const px = Math.cos(angle) * point.radius * R
      const pz = Math.sin(angle) * point.radius * R
      const ex = px * cosRing - pz * sinRing
      const flat = (px * sinRing + pz * cosRing) * ringSquash
      ringX.push(cx + ex)
      ringY.push(cy + flat * cosTilt)
      ringFront.push(flat * sinTilt > 0)
    }
    stepScatter(ringScatter, ringX, ringY, t, dt, R, 17)

    const drawRing = (front: boolean) => {
      for (let i = 0; i < ring.length; i++) {
        const point = ring[i]
        if (ringFront[i] !== front) continue
        const s = ringScatter[i]
        const twinkle = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.1 + point.phase))
        const alpha = Math.min(0.9, (front ? 0.35 + twinkle * 0.4 : 0.12 + twinkle * 0.15) * boost)
        ctx!.beginPath()
        ctx!.arc(ringX[i] + s.ox, ringY[i] + s.oy, point.size * particleScale, 0, Math.PI * 2)
        ctx!.fillStyle = rgba(palette.light, alpha)
        ctx!.fill()
      }
    }

    drawRing(false)

    const projected = sphere.map((point, index) => {
      const x = point.x * cosSpin + point.z * sinSpin
      const z = -point.x * sinSpin + point.z * cosSpin
      const y = point.y * cosTilt - z * sinTilt
      const depth = point.y * sinTilt + z * cosTilt
      return { x: cx + x * R, y: cy + y * R, depth, point, index }
    })
    stepScatter(
      sphereScatter,
      projected.map((p) => p.x),
      projected.map((p) => p.y),
      t,
      dt,
      R,
      1,
    )
    projected.sort((a, b) => a.depth - b.depth)

    for (const { x, y, depth, point, index } of projected) {
      const s = sphereScatter[index]
      const front = (depth + 1) / 2
      const twinkle = 0.7 + 0.3 * Math.sin(t * 1.4 + point.phase)
      const alpha = Math.min(1, (0.12 + front * 0.78) * twinkle * boost)
      const size = point.size * (0.55 + front * 0.65) * particleScale
      ctx!.beginPath()
      ctx!.arc(x + s.ox, y + s.oy, size, 0, Math.PI * 2)
      const color =
        point.kind === 'light'
          ? palette.light
          : point.kind === 'land'
            ? palette.land
            : point.kind === 'storm'
              ? palette.storm
              : palette.rgb
      ctx!.fillStyle = rgba(color, alpha)
      ctx!.fill()
    }

    drawRing(true)
  }

  resize()

  const observer = new ResizeObserver(() => {
    resize()
    if (reducedMotion.value) draw(4200)
  })
  observer.observe(element)

  const themeObserver = new MutationObserver(() => {
    if (reducedMotion.value) draw(4200)
  })
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })

  if (!reducedMotion.value) {
    const loop = (time: number) => {
      if (disposed) return
      draw(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
  } else {
    draw(4200)
  }

  stop = () => {
    disposed = true
    cancelAnimationFrame(raf)
    observer.disconnect()
    themeObserver.disconnect()
    if (interactive) {
      element.removeEventListener('pointerenter', onPointerEnter)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerleave', onPointerLeave)
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('pointercancel', onPointerUp)
    }
  }
}

onMounted(mount)
watch(reducedMotion, mount)
onBeforeUnmount(() => stop?.())
</script>

<template>
  <canvas ref="canvas" class="planet-loading" aria-hidden="true" />
</template>

<style scoped>
.planet-loading {
  display: block;
}
</style>
