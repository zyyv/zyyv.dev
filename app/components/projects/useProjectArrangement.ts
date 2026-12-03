import { useResizeObserver } from '@vueuse/core'
import { useAnimate, useReducedMotion } from 'motion-v'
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
import { arrangeProjectCards } from './projectLayout'

interface ProjectTile {
  repo: { id: number }
  angle: number
  rank: number
}

export function useProjectArrangement(
  viewport: Readonly<ShallowRef<HTMLElement | null>>,
  tiles: Readonly<ShallowRef<HTMLElement[] | null>>,
  cards: ProjectTile[],
) {
  const board = useTemplateRef<HTMLDivElement>('board')
  const [, animate] = useAnimate()
  const reducedMotion = useReducedMotion()
  const layout = shallowRef<ReturnType<typeof arrangeProjectCards>>()
  const settled = shallowRef(false)
  const metadata = new Map(cards.map((card) => [card.repo.id, card]))
  let lastSizes = new Map<number, string>()
  let cleanup: Array<() => void> = []

  function finishArrangement() {
    if (settled.value) return
    settled.value = true
    for (const restore of cleanup) restore()
    cleanup = []
  }

  function measure() {
    return (tiles.value ?? []).flatMap((element) => {
      const id = Number(element.dataset.projectId)
      const card = metadata.get(id)
      return card
        ? [
            {
              id,
              element,
              angle: card.angle,
              rank: card.rank,
              width: element.offsetWidth,
              height: element.offsetHeight,
            },
          ]
        : []
    })
  }

  function arrange(sizes: ReturnType<typeof measure>) {
    if (!sizes.length || sizes.some(({ width, height }) => !width || !height)) return false
    const signature = new Map(sizes.map(({ id, width, height }) => [id, width + '×' + height]))
    if (
      lastSizes.size === signature.size &&
      sizes.every(({ id }) => lastSizes.get(id) === signature.get(id))
    ) {
      return false
    }

    lastSizes = signature
    layout.value = arrangeProjectCards(sizes)
    return true
  }

  onMounted(async () => {
    const sizes = measure()
    const canAnimate = !reducedMotion.value && !viewport.value?.contains(document.activeElement)
    const origins = canAnimate ? sizes.map(({ element }) => element.getBoundingClientRect()) : []
    if (!arrange(sizes)) return
    if (!canAnimate) {
      finishArrangement()
      return
    }

    // The grid and the packed layout share the same elements. Invert their position
    // change before paint, then let Motion move each element to its canvas position.
    await nextTick()
    const positions = layout.value?.positions
    if (settled.value || !board.value || !viewport.value || !positions) return

    const frame = viewport.value.getBoundingClientRect()
    const bounds = board.value.getBoundingClientRect()
    const animations = sizes.flatMap(({ id, element, width, height, angle }, index) => {
      const origin = origins[index]
      const position = positions.get(id)
      if (!origin || !position) return []

      const left = bounds.left + position.left
      const top = bounds.top + position.top
      if (
        Math.max(origin.right, left + width) <= frame.left ||
        Math.min(origin.left, left) >= frame.right ||
        Math.max(origin.bottom, top + height) <= frame.top ||
        Math.min(origin.top, top) >= frame.bottom
      ) {
        return []
      }

      const x = origin.left + origin.width / 2 - (left + width / 2)
      const y = origin.top + origin.height / 2 - (top + height / 2)
      const start = `translate3d(${x}px, ${y}px, 0) rotate(0deg)`
      const end = `translate3d(0, 0, 0) rotate(${angle}deg)`
      element.style.transform = start
      const controls = animate(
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
      return [controls.finished]
    })
    void Promise.allSettled(animations).then(finishArrangement)
  })

  useResizeObserver(
    () => (!layout.value || settled.value ? (tiles.value ?? []) : []),
    () => {
      if (arrange(measure()) && !settled.value) finishArrangement()
    },
  )

  watch(reducedMotion, (reduce) => {
    if (reduce) finishArrangement()
  })
  onBeforeUnmount(finishArrangement)

  return {
    active: computed(() => Boolean(layout.value)),
    board,
    layout,
    settled,
    finishArrangement,
  }
}
