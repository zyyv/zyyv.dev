import { useIntersectionObserver } from '@vueuse/core'
import { onScopeDispose, shallowRef, watch, type ShallowRef } from 'vue'

type ElementRef = Readonly<ShallowRef<HTMLElement | null>>
type Flag = Readonly<ShallowRef<boolean>>

const visibleFraction = 0.12
const batchSize = 2
const batchDelay = 240

export function useProjectPreviews(
  viewport: ElementRef,
  tiles: Readonly<ShallowRef<HTMLElement[] | null>>,
  settled: Flag,
  panning: Flag,
) {
  const enabled = shallowRef(new Set<number>())
  const pending = new Set<number>()
  let timer: ReturnType<typeof setTimeout> | undefined

  function schedule() {
    if (timer !== undefined || !pending.size || panning.value) return

    timer = setTimeout(() => {
      timer = undefined
      if (panning.value || !pending.size) return

      const batch = [...pending].slice(0, batchSize)
      for (const id of batch) pending.delete(id)
      enabled.value = new Set([...enabled.value, ...batch])
      schedule()
    }, batchDelay)
  }

  useIntersectionObserver(
    () =>
      settled.value
        ? (tiles.value?.filter((tile) => tile.hasAttribute('data-project-preview')) ?? [])
        : [],
    (entries) => {
      for (const entry of entries) {
        const id = Number((entry.target as HTMLElement).dataset.projectId)
        if (
          entry.isIntersecting &&
          entry.intersectionRatio >= visibleFraction &&
          !enabled.value.has(id)
        ) {
          pending.add(id)
        } else {
          pending.delete(id)
        }
      }
      schedule()
    },
    { root: viewport, threshold: visibleFraction },
  )

  watch(panning, (dragging) => {
    if (!dragging) schedule()
  })

  onScopeDispose(() => clearTimeout(timer))
  return enabled
}
