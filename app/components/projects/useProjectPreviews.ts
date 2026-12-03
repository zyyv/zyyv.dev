import { useIntersectionObserver } from '@vueuse/core'
import { onScopeDispose, shallowRef, watch, type ShallowRef } from 'vue'

type ElementRef = Readonly<ShallowRef<HTMLElement | null>>
type Flag = Readonly<ShallowRef<boolean>>

const visibleFraction = 0.12
const maxActivePreviews = 4
const batchDelay = 240

export function useProjectPreviews(
  viewport: ElementRef,
  tiles: Readonly<ShallowRef<HTMLElement[] | null>>,
  requested: Flag,
  settled: Flag,
  panning: Flag,
) {
  const enabled = shallowRef(new Set<number>())
  const pending = new Set<number>()
  let timer: ReturnType<typeof setTimeout> | undefined

  function schedule() {
    if (
      timer !== undefined ||
      !pending.size ||
      panning.value ||
      enabled.value.size >= maxActivePreviews
    )
      return

    timer = setTimeout(() => {
      timer = undefined
      if (panning.value || enabled.value.size >= maxActivePreviews) return

      const id = pending.values().next().value
      if (id === undefined) return
      pending.delete(id)
      enabled.value = new Set([...enabled.value, id])
      schedule()
    }, batchDelay)
  }

  useIntersectionObserver(
    () =>
      requested.value && settled.value
        ? (tiles.value?.filter((tile) => tile.hasAttribute('data-project-preview')) ?? [])
        : [],
    (entries) => {
      let nextEnabled: Set<number> | undefined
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
        if (!entry.isIntersecting && enabled.value.has(id)) {
          nextEnabled ??= new Set(enabled.value)
          nextEnabled.delete(id)
        }
      }
      if (nextEnabled) enabled.value = nextEnabled
      schedule()
    },
    { root: viewport, threshold: [0, visibleFraction] },
  )

  watch(panning, (dragging) => {
    if (!dragging) schedule()
  })

  onScopeDispose(() => clearTimeout(timer))
  return enabled
}
