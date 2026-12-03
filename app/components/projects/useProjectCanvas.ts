import { useResizeObserver } from '@vueuse/core'
import { play } from 'cuelume'
import { computed, shallowRef, type ShallowRef } from 'vue'

interface Point {
  x: number
  y: number
}

interface Camera extends Point {
  scale: number
}

type ElementRef = Readonly<ShallowRef<HTMLElement | null>>

const zoomStep = 1.25
const maxZoom = 2
const center: Point = { x: 0, y: 0 }
const defaultCamera: Camera = { ...center, scale: 1 }

function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
}

function distance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y)
}

export function useProjectCanvas(
  viewport: ElementRef,
  board: ElementRef,
  [heading, tools]: readonly [ElementRef, ElementRef],
  active: Readonly<ShallowRef<boolean>>,
) {
  const camera = shallowRef(defaultCamera)
  const minZoom = shallowRef(0.2)
  const panning = shallowRef(false)
  let clearSpace = { top: 0, bottom: 0 }
  const pointers = new Map<number, Point>()

  let fittedView = false
  let suppressClick = false
  let lastWheelEvent = -Infinity

  const canvasStyle = computed(() => {
    const { x, y, scale } = camera.value
    return {
      '--canvas-x': `${x}px`,
      '--canvas-y': `${y}px`,
      '--canvas-scale': scale,
    }
  })

  function updateFit() {
    if (!viewport.value || !board.value || !active.value) return

    const { clientWidth, clientHeight } = viewport.value
    const { offsetWidth, offsetHeight } = board.value
    if (!offsetWidth || !offsetHeight) return

    const top = (heading.value?.offsetTop ?? 0) + (heading.value?.offsetHeight ?? 0)
    const bottom = tools.value?.offsetHeight ?? 0
    const insetScale = Math.min(1, (clientHeight * 0.8) / (top + bottom))
    clearSpace = { top: top * insetScale, bottom: bottom * insetScale }
    const margin = clientWidth < 600 ? 24 : 64
    const widthScale = (clientWidth - margin) / offsetWidth
    const heightScale =
      (clientHeight - Math.max(margin, clearSpace.top + clearSpace.bottom)) / offsetHeight
    const fitScale = Math.min(widthScale, heightScale, 1)
    minZoom.value = Math.min(0.2, fitScale)
    if (!fittedView) return

    const y = (clearSpace.top - clearSpace.bottom) / 2
    camera.value = { x: 0, y, scale: fitScale }
  }

  function fitProjects() {
    fittedView = true
    updateFit()
  }

  useResizeObserver([viewport, board, heading, tools], updateFit)

  function relativeToCenter(point: Point): Point {
    const rect = viewport.value!.getBoundingClientRect()
    return { x: point.x - rect.left - rect.width / 2, y: point.y - rect.top - rect.height / 2 }
  }

  function panBy(x: number, y: number) {
    fittedView = false
    const current = camera.value
    camera.value = { ...current, x: current.x + x, y: current.y + y }
  }

  function zoomAt(factor: number, from = center, to = from) {
    const current = camera.value
    const scale = Math.min(maxZoom, Math.max(minZoom.value, current.scale * factor))
    const ratio = scale / current.scale
    if (ratio === 1 && from.x === to.x && from.y === to.y) return false

    fittedView = false
    camera.value = {
      scale,
      x: to.x - (from.x - current.x) * ratio,
      y: to.y - (from.y - current.y) * ratio,
    }
    return true
  }

  function zoomIn() {
    zoomAt(zoomStep)
  }

  function zoomOut() {
    zoomAt(1 / zoomStep)
  }

  function moveWithWheel(event: WheelEvent) {
    if (!active.value || !event.cancelable) return

    event.preventDefault()
    const now = performance.now()
    const firstInBurst = now - lastWheelEvent > 180
    lastWheelEvent = now

    const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1
    if (!event.ctrlKey && (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))) {
      const x = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX
      panBy(-x * multiplier, event.shiftKey ? 0 : -event.deltaY * multiplier)
      if (firstInBurst) play('scan', { volume: 0.3 })
      return
    }

    const anchor = relativeToCenter({ x: event.clientX, y: event.clientY })
    const changed = zoomAt(Math.exp(-event.deltaY * multiplier * 0.0025), anchor)
    if (changed && firstInBurst) play('pulse', { volume: 0.35 })
  }

  function startPointer(event: PointerEvent) {
    if (!active.value || (event.button !== 0 && event.button !== 1)) return
    if (pointers.size >= 2 || (pointers.size && event.pointerType !== 'touch')) return

    if (!pointers.size) suppressClick = false
    if (event.button === 1) event.preventDefault()
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointers.size === 2) {
      panning.value = suppressClick = true
      for (const id of pointers.keys()) viewport.value?.setPointerCapture(id)
    }
  }

  function movePointer(event: PointerEvent) {
    const previous = pointers.get(event.pointerId)
    if (!previous) return

    const next = { x: event.clientX, y: event.clientY }
    if (pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)![1]
      const from = relativeToCenter(midpoint(previous, other))
      const to = relativeToCenter(midpoint(next, other))
      zoomAt(Math.max(1, distance(next, other)) / Math.max(1, distance(previous, other)), from, to)
    } else {
      if (!panning.value && distance(previous, next) < 5) return
      if (!panning.value) viewport.value?.setPointerCapture(event.pointerId)
      panning.value = suppressClick = true
      panBy(next.x - previous.x, next.y - previous.y)
    }
    pointers.set(event.pointerId, next)
  }

  function endPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId) || pointers.size) return

    if (panning.value && event.type === 'pointerup') play('droplet', { volume: 0.35 })
    panning.value = false
  }

  function leavePointer(event: PointerEvent) {
    if (!panning.value && event.pointerType === 'mouse') endPointer(event)
  }

  function preventDragClick(event: MouseEvent) {
    if (!suppressClick || !event.detail) return
    event.preventDefault()
    event.stopPropagation()
  }

  function useKeyboard(event: KeyboardEvent) {
    if (
      !active.value ||
      event.target !== viewport.value ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return

    const directions: Record<string, Point> = {
      ArrowLeft: { x: 70, y: 0 },
      ArrowRight: { x: -70, y: 0 },
      ArrowUp: { x: 0, y: 70 },
      ArrowDown: { x: 0, y: -70 },
    }
    const direction = directions[event.key]
    if (direction) {
      event.preventDefault()
      panBy(direction.x, direction.y)
      if (!event.repeat) play('scan', { volume: 0.3 })
    } else if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault()
      const changed = zoomAt(event.key === '-' ? 1 / zoomStep : zoomStep)
      if (changed && !event.repeat) play('pulse')
    } else if (event.key === 'Home') {
      event.preventDefault()
      fitProjects()
      if (!event.repeat) play('droplet')
    }
  }

  function revealFocusedCard(event: FocusEvent) {
    if (!viewport.value || !active.value || !(event.target instanceof HTMLElement)) return
    if (!event.target.matches(':focus-visible') || !board.value?.contains(event.target)) return

    const frame = viewport.value.getBoundingClientRect()
    const target = (event.target.closest('article') ?? event.target).getBoundingClientRect()
    const padding = 12

    function correction(start: number, end: number, frameStart: number, frameEnd: number) {
      if (end - start > frameEnd - frameStart - padding * 2) {
        return (frameStart + frameEnd - start - end) / 2
      }
      if (start < frameStart + padding) return frameStart + padding - start
      if (end > frameEnd - padding) return frameEnd - padding - end
      return 0
    }

    const x = correction(target.left, target.right, frame.left, frame.right)
    const y = correction(
      target.top,
      target.bottom,
      frame.top + clearSpace.top,
      frame.bottom - clearSpace.bottom,
    )
    if (x || y) panBy(x, y)
  }

  return {
    canvasStyle,
    panning,
    scale: computed(() => camera.value.scale),
    canZoomIn: computed(() => camera.value.scale < maxZoom),
    canZoomOut: computed(() => camera.value.scale > minZoom.value),
    fitProjects,
    zoomIn,
    zoomOut,
    moveWithWheel,
    startPointer,
    movePointer,
    endPointer,
    leavePointer,
    preventDragClick,
    useKeyboard,
    revealFocusedCard,
  }
}
