import { useResizeObserver } from '@vueuse/core'
import { play } from 'cuelume'
import { useReducedMotion } from 'motion-v'
import { computed, onScopeDispose, shallowRef, type ShallowRef } from 'vue'

interface Point {
  x: number
  y: number
}

interface Camera extends Point {
  scale: number
}

interface Pinch {
  anchor: Point
  distance: number
  scale: number
}

type ElementRef = Readonly<ShallowRef<HTMLElement | null>>

const zoomStep = 1.25
const maxZoom = 2
const controlDampingMs = 80
const wheelDampingMs = 45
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
  tools: ElementRef,
  active: Readonly<ShallowRef<boolean>>,
) {
  const minZoom = shallowRef(0.2)
  const panning = shallowRef(false)
  const zoomDamping = shallowRef(0)
  const zooming = computed(() => zoomDamping.value > 0)
  const renderedScale = shallowRef(defaultCamera.scale)
  const reducedMotion = useReducedMotion()
  let targetCamera = defaultCamera
  let renderedCamera = defaultCamera
  let frame: number | undefined
  let lastFrameTime: number | undefined
  let toolsInset = 0
  const pointers = new Map<number, Point>()
  let dragStart = center
  let pinch: Pinch | undefined

  let fittedView = false
  let suppressClick = false
  let lastWheelEvent = -Infinity

  function renderCamera(timestamp: number) {
    frame = undefined
    let next = targetCamera
    if (zooming.value && !reducedMotion.value) {
      const elapsed = lastFrameTime === undefined ? 1000 / 60 : timestamp - lastFrameTime
      const blend = 1 - Math.exp(-elapsed / zoomDamping.value)
      const { x, y, scale } = renderedCamera
      // Use the same blend for position and scale to preserve anchored zooms.
      next = {
        x: x + (targetCamera.x - x) * blend,
        y: y + (targetCamera.y - y) * blend,
        scale: scale + (targetCamera.scale - scale) * blend,
      }
      if (
        Math.abs(targetCamera.scale - next.scale) < 0.0005 &&
        distance(targetCamera, next) < 0.25
      ) {
        next = targetCamera
      }
    }

    if (board.value) {
      board.value.style.transform = `translate(-50%, -50%) translate3d(${next.x}px, ${next.y}px, 0) scale(${next.scale})`
    }
    renderedCamera = next
    renderedScale.value = next.scale

    if (next === targetCamera) {
      lastFrameTime = undefined
      zoomDamping.value = 0
    } else {
      lastFrameTime = timestamp
      frame = requestAnimationFrame(renderCamera)
    }
  }

  function setCamera(next: Camera, damping = 0) {
    targetCamera = next
    zoomDamping.value = damping
    frame ??= requestAnimationFrame(renderCamera)
  }

  function interruptZoom() {
    if (!zooming.value) return

    fittedView = false
    setCamera(renderedCamera)
  }

  onScopeDispose(() => {
    if (frame !== undefined) cancelAnimationFrame(frame)
  })

  function updateFit(damping: number) {
    if (!viewport.value || !board.value || !active.value) return

    const { clientWidth, clientHeight } = viewport.value
    const { offsetWidth, offsetHeight } = board.value
    if (!clientWidth || !clientHeight || !offsetWidth || !offsetHeight) return

    toolsInset = Math.min(tools.value?.offsetHeight ?? 0, clientHeight * 0.4)
    const margin = Math.min(clientWidth < 600 ? 24 : 64, clientWidth / 2, clientHeight / 2)
    const widthScale = (clientWidth - margin) / offsetWidth
    const heightScale = (clientHeight - Math.max(margin, toolsInset * 2)) / offsetHeight
    const fitScale = Math.min(widthScale, heightScale, 1)
    minZoom.value = Math.min(0.2, fitScale)
    if (!fittedView) return

    setCamera({ ...center, scale: fitScale }, damping)
  }

  function fitProjects() {
    fittedView = true
    updateFit(controlDampingMs)
  }

  function resetCamera(alignTop: boolean) {
    if (!viewport.value || !board.value) return

    fittedView = false
    const y = alignTop
      ? Math.max(0, (board.value.offsetHeight - viewport.value.clientHeight) / 2)
      : 0
    if (frame !== undefined) cancelAnimationFrame(frame)
    targetCamera = { ...defaultCamera, y }
    zoomDamping.value = 0
    renderCamera(performance.now())
  }

  useResizeObserver([viewport, board, tools], () => updateFit(zoomDamping.value))

  function relativeToCenter(point: Point): Point {
    const { left, top, width, height } = viewport.value!.getBoundingClientRect()
    return { x: point.x - left - width / 2, y: point.y - top - height / 2 }
  }

  function panBy(x: number, y: number, damping = 0) {
    fittedView = false
    setCamera({ ...targetCamera, x: targetCamera.x + x, y: targetCamera.y + y }, damping)
  }

  function clampZoom(scale: number) {
    return Math.min(maxZoom, Math.max(minZoom.value, scale))
  }

  function zoomAt(factor: number, anchor: Point, damping: number) {
    const current = targetCamera
    const scale = clampZoom(current.scale * factor)
    const ratio = scale / current.scale
    if (ratio === 1) return false

    fittedView = false
    setCamera(
      {
        scale,
        x: anchor.x - (anchor.x - current.x) * ratio,
        y: anchor.y - (anchor.y - current.y) * ratio,
      },
      damping,
    )
    return true
  }

  function zoomIn() {
    return zoomAt(zoomStep, center, controlDampingMs)
  }

  function zoomOut() {
    return zoomAt(1 / zoomStep, center, controlDampingMs)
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
      panBy(-x * multiplier, event.shiftKey ? 0 : -event.deltaY * multiplier, zoomDamping.value)
      if (firstInBurst) play('scan', { volume: 0.3 })
      return
    }

    const anchor = relativeToCenter({ x: event.clientX, y: event.clientY })
    const changed = zoomAt(Math.exp(-event.deltaY * multiplier * 0.0025), anchor, wheelDampingMs)
    if (changed && firstInBurst) play('pulse', { volume: 0.35 })
  }

  function startPointer(event: PointerEvent) {
    if (!active.value || (event.button !== 0 && event.button !== 1)) return
    if (pointers.size >= 2 || (pointers.size && event.pointerType !== 'touch')) return

    const point = { x: event.clientX, y: event.clientY }
    if (!pointers.size) {
      dragStart = point
      suppressClick = false
    }
    if (event.button === 1) event.preventDefault()
    const first = pointers.values().next().value
    pointers.set(event.pointerId, point)

    if (first) {
      interruptZoom()
      const { x, y, scale } = targetCamera
      const focus = relativeToCenter(midpoint(first, point))
      // Remember the board point under the fingers for the lifetime of the pinch.
      pinch = {
        anchor: { x: (focus.x - x) / scale, y: (focus.y - y) / scale },
        distance: Math.max(1, distance(first, point)),
        scale,
      }
      panning.value = suppressClick = true
      for (const id of pointers.keys()) viewport.value?.setPointerCapture(id)
    }
  }

  function movePointer(event: PointerEvent) {
    const previous = pointers.get(event.pointerId)
    if (!previous) return

    const next = { x: event.clientX, y: event.clientY }
    pointers.set(event.pointerId, next)

    if (pinch) {
      const [first, second] = pointers.values()
      const focus = relativeToCenter(midpoint(first!, second!))
      const scale = clampZoom(
        (pinch.scale * Math.max(1, distance(first!, second!))) / pinch.distance,
      )
      fittedView = false
      setCamera({ x: focus.x - pinch.anchor.x * scale, y: focus.y - pinch.anchor.y * scale, scale })
      return
    }

    const origin = panning.value ? previous : dragStart
    const dx = next.x - origin.x
    const dy = next.y - origin.y
    if (!dx && !dy) return

    if (!panning.value) {
      if (dx * dx + dy * dy < 25) return
      interruptZoom()
      viewport.value?.setPointerCapture(event.pointerId)
      panning.value = suppressClick = true
    }
    panBy(dx, dy)
  }

  function endPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return

    pinch = undefined
    if (pointers.size) return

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
      const changed = event.key === '-' ? zoomOut() : zoomIn()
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

    interruptZoom()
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
    const y = correction(target.top, target.bottom, frame.top, frame.bottom - toolsInset)
    if (x || y) panBy(x, y)
  }

  return {
    panning,
    zooming,
    zoomPercent: computed(() => Math.round(renderedScale.value * 100)),
    canZoomIn: computed(() => renderedScale.value < maxZoom),
    canZoomOut: computed(() => renderedScale.value > minZoom.value),
    fitProjects,
    resetCamera,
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
