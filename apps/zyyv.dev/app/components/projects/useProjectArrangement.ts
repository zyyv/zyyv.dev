import { useResizeObserver } from '@vueuse/core'
import { animateMini, useReducedMotion } from 'motion-v'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
  type ShallowRef,
} from 'vue'
import { arrangeMasonryCards, arrangeProjectCards, type ProjectLayout } from './projectLayout'

interface ProjectTile {
  repo: { id: number }
  angle: number
  rank: number
}

function getTransform(element: HTMLElement) {
  const { transform } = getComputedStyle(element)
  return new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
}

function isVisible(bounds: DOMRect, frame: DOMRect) {
  return (
    bounds.right > frame.left &&
    bounds.left < frame.right &&
    bounds.bottom > frame.top &&
    bounds.top < frame.bottom
  )
}

export function useProjectArrangement(
  viewport: Readonly<ShallowRef<HTMLElement | null>>,
  tiles: Readonly<ShallowRef<HTMLElement[] | null>>,
  cards: ProjectTile[],
) {
  const board = useTemplateRef<HTMLDivElement>('board')
  const reducedMotion = useReducedMotion()
  const layout = shallowRef<ProjectLayout>()
  const masonry = shallowRef(false)
  const settled = shallowRef(false)
  let lastSignature = ''
  let transitionId = 0
  let cleanup: Array<() => void> = []

  function finishArrangement() {
    if (settled.value) return
    settled.value = true
    for (const restore of cleanup) restore()
    cleanup = []
  }

  function measure() {
    const elements = new Map((tiles.value ?? []).map((el) => [Number(el.dataset.projectId), el]))
    return cards.flatMap(({ repo: { id }, angle, rank }) => {
      const element = elements.get(id)
      return element
        ? [
            {
              id,
              element,
              angle,
              rank,
              width: element.offsetWidth,
              height: element.offsetHeight,
            },
          ]
        : []
    })
  }

  function arrange(sizes: ReturnType<typeof measure>, useMasonry = masonry.value) {
    if (!sizes.length || sizes.some(({ width, height }) => !width || !height)) return false
    const viewportWidth = viewport.value?.clientWidth ?? 0
    const dimensions = sizes.map(({ id, width, height }) => `${id}:${width}×${height}`).join(',')
    const signature = `${useMasonry ? viewportWidth : 'circle'}:${dimensions}`
    if (signature === lastSignature) return false

    lastSignature = signature
    masonry.value = useMasonry
    layout.value = useMasonry
      ? arrangeMasonryCards(sizes, viewportWidth)
      : arrangeProjectCards(sizes)
    return true
  }

  async function animateArrangement(
    sizes: ReturnType<typeof measure>,
    canAnimate: boolean,
    resetCamera?: (alignTop: boolean) => void,
  ) {
    const id = ++transitionId
    const oldScale = canAnimate && board.value ? getTransform(board.value).a : 1
    const origins = canAnimate
      ? sizes.map(({ element }) => ({
          bounds: element.getBoundingClientRect(),
          transform: getTransform(element),
        }))
      : []
    // Capture the current animation frame before clearing any previous transition.
    finishArrangement()
    settled.value = !canAnimate
    await nextTick()
    if (id !== transitionId) return
    resetCamera?.(masonry.value)
    if (settled.value || !board.value || !viewport.value) return

    const frame = viewport.value.getBoundingClientRect()
    const scale = getTransform(board.value).a
    const destinations = sizes.flatMap(({ element, angle }, index) => {
      const origin = origins[index]
      const destination = element.getBoundingClientRect()
      if (!origin || (!isVisible(origin.bounds, frame) && !isVisible(destination, frame))) return []

      const { bounds, transform } = origin
      const x = (bounds.left + bounds.width / 2 - destination.left - destination.width / 2) / scale
      const y = (bounds.top + bounds.height / 2 - destination.top - destination.height / 2) / scale
      const startAngle = (Math.atan2(transform.b, transform.a) * 180) / Math.PI
      const startScale = (Math.hypot(transform.a, transform.b) * oldScale) / scale
      const endAngle = masonry.value ? 0 : angle
      return [{ element, x, y, startAngle, startScale, endAngle, index }]
    })

    const animations = destinations.map(
      ({ element, x, y, startAngle, startScale, endAngle, index }) => {
        const start = `translate3d(${x}px, ${y}px, 0) rotate(${startAngle}deg) scale(${startScale})`
        const end = `translate3d(0, 0, 0) rotate(${endAngle}deg) scale(1)`
        element.style.transform = start
        const controls = animateMini(
          element,
          { transform: [start, end] },
          {
            duration: 0.9,
            delay: Math.min(index, 9) * 0.022,
            ease: [0.22, 0.61, 0.36, 1],
          },
        )
        cleanup.push(() => {
          controls.cancel()
          element.style.removeProperty('transform')
        })
        return controls.finished
      },
    )
    void Promise.allSettled(animations).then(() => {
      if (id === transitionId) finishArrangement()
    })
  }

  function toggleLayout(resetCamera: (alignTop: boolean) => void) {
    const sizes = measure()
    if (arrange(sizes, !masonry.value)) {
      void animateArrangement(sizes, !reducedMotion.value, resetCamera)
    }
  }

  onMounted(() => {
    const sizes = measure()
    const canAnimate = !reducedMotion.value && !viewport.value?.contains(document.activeElement)
    if (arrange(sizes)) void animateArrangement(sizes, canAnimate)
  })

  useResizeObserver(
    () => (!layout.value || settled.value ? [viewport.value, ...(tiles.value ?? [])] : []),
    () => {
      if (arrange(measure()) && !settled.value) finishArrangement()
    },
  )

  watch(reducedMotion, (reduce) => {
    if (reduce) finishArrangement()
  })
  onBeforeUnmount(() => {
    transitionId++
    finishArrangement()
  })

  return {
    active: computed(() => Boolean(layout.value)),
    board,
    layout,
    masonry,
    settled,
    finishArrangement,
    toggleLayout,
  }
}
