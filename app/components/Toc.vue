<script lang="ts" setup>
import { motion, useReducedMotion } from 'motion-v'
import { proseHeadingClick } from '~/utils'

interface TocLink {
  id: string
  text: string
  depth: number
  children?: TocLink[]
}

const { links } = defineProps<{ links: TocLink[] }>()
const entries = computed(() => {
  const baseDepth = Math.min(...links.map(({ depth }) => depth))
  const flatten = (items: TocLink[]): TocLink[] =>
    items.flatMap((link) => [link, ...flatten(link.children ?? [])])

  return flatten(links).map((link) => ({
    ...link,
    railX: 4 + Math.max(0, link.depth - baseDepth) * 9,
  }))
})

const list = useTemplateRef<HTMLUListElement>('list')
const rail = useTemplateRef<SVGPathElement>('rail')
const rows = shallowRef<{ x: number; top: number; bottom: number }[]>([])
const activeRange = shallowRef({ first: -1, last: -1 })
const highlight = shallowRef<{ start: number; end: number }>()
const scrollingUp = shallowRef(false)
const reduceMotion = useReducedMotion()
const transition = computed(() => ({
  duration: reduceMotion.value ? 0 : 0.24,
  ease: [0.22, 0.61, 0.36, 1] as const,
}))
const bend = 5
let headings: { index: number; element: HTMLElement }[] = []
let previousScrollY: number | undefined
let frame: number | undefined

const railPath = computed(() => {
  const first = rows.value[0]
  const last = rows.value.at(-1)
  if (!first || !last) return ''

  let path = `M ${first.x} ${first.top + bend}`
  for (const [index, row] of rows.value.entries()) {
    const previous = rows.value[index - 1]
    if (!previous || previous.x === row.x) continue
    path += ` V ${row.top - bend} C ${previous.x} ${row.top} ${row.x} ${row.top} ${row.x} ${row.top + bend}`
  }
  return `${path} V ${last.bottom - bend}`
})

function refresh() {
  if (!list.value) return

  const items = list.value.children
  rows.value = entries.value.flatMap(({ railX }, index) => {
    const row = items[index]
    return row instanceof HTMLElement
      ? [{ x: railX, top: row.offsetTop, bottom: row.offsetTop + row.offsetHeight }]
      : []
  })
  headings = entries.value.flatMap(({ id }, index) => {
    const element = document.getElementById(id)
    return element ? [{ index, element }] : []
  })
  scheduleScrollUpdate()
}

function updateScroll() {
  frame = undefined
  const { scrollY, innerHeight } = window
  if (previousScrollY !== undefined && scrollY !== previousScrollY) {
    scrollingUp.value = scrollY < previousScrollY
  }
  previousScrollY = scrollY

  const firstHeading = headings[0]?.element
  const readingLine = firstHeading ? parseFloat(getComputedStyle(firstHeading).scrollMarginTop) : 0
  let first = -1
  let last = -1
  for (const { index, element } of headings) {
    const top = element.getBoundingClientRect().top
    if (top >= innerHeight) break
    if (first === -1 || top <= readingLine + 1) first = index
    last = index
  }

  if (first !== activeRange.value.first || last !== activeRange.value.last) {
    activeRange.value = { first, last }
  }
}

function scheduleScrollUpdate() {
  frame ??= requestAnimationFrame(updateScroll)
}

// Translate a row edge to a distance along the curve for both the stroke and the dot.
function pathProgress(path: SVGPathElement, y: number, length: number) {
  let start = 0
  let end = length
  while (end - start > 0.1) {
    const middle = (start + end) / 2
    if (path.getPointAtLength(middle).y < y) start = middle
    else end = middle
  }
  return (start + end) / (2 * length)
}

watch(
  [rail, railPath, activeRange],
  () => {
    const path = rail.value
    const first = rows.value[activeRange.value.first]
    const last = rows.value[activeRange.value.last]
    const length = path?.getTotalLength() ?? 0
    highlight.value =
      path && first && last && length > 0
        ? {
            start: pathProgress(path, first.top + bend, length),
            end: pathProgress(path, last.bottom - bend, length),
          }
        : undefined
  },
  { flush: 'post' },
)

watch([list, entries], refresh, { flush: 'post' })
useResizeObserver([list, computed(() => list.value?.closest('article'))], refresh)
useEventListener(['scroll', 'resize'], scheduleScrollUpdate, { passive: true })
onBeforeUnmount(() => {
  if (frame !== undefined) cancelAnimationFrame(frame)
})
</script>

<template>
  <nav class="toc" aria-label="Article sections">
    <ul ref="list" class="toc__list">
      <li v-for="(entry, index) in entries" :key="entry.id">
        <a
          :href="`#${entry.id}`"
          :style="{ paddingInlineStart: `${entry.railX + 12}px` }"
          :class="{ 'toc__link--active': index >= activeRange.first && index <= activeRange.last }"
          :aria-current="index === activeRange.first ? 'location' : undefined"
          class="toc__link"
          data-motion-reveal
          data-cuelume-hover="tick"
          data-cuelume-toggle="page"
          @click="proseHeadingClick($event, entry.id)"
          >{{ entry.text }}</a
        >
      </li>
    </ul>

    <svg v-if="railPath" class="toc__rail" aria-hidden="true" focusable="false">
      <path ref="rail" :d="railPath" class="toc__track" />
      <motion.path
        v-if="highlight"
        :d="railPath"
        :initial="false"
        :animate="{
          pathLength: highlight.end - highlight.start,
          pathOffset: highlight.start,
        }"
        :transition="transition"
        class="toc__track toc__track--active"
      />
    </svg>
    <motion.span
      v-if="highlight"
      class="toc__dot"
      :initial="false"
      :style="{ offsetPath: `path('${railPath}')` }"
      :animate="{ offsetDistance: `${(scrollingUp ? highlight.start : highlight.end) * 100}%` }"
      :transition="transition"
      aria-hidden="true"
    />
  </nav>
</template>

<style scoped>
.toc {
  --toc-accent: #0f766e;

  position: relative;
  font-size: 0.8125rem;
  line-height: 1.5;
}

:global(.dark .toc) {
  --toc-accent: #79d8ca;
}

.toc__list {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
}

.toc__link {
  display: block;
  padding-block: 0.3rem;
  color: var(--post-muted, color-mix(in srgb, currentColor 68%, transparent));
  text-decoration: none;
  overflow-wrap: anywhere;
  transition: color 180ms ease;
}

.toc__link--active {
  color: var(--toc-accent);
}

.toc__link:focus-visible {
  outline: 1px solid var(--toc-accent);
  outline-offset: -1px;
  border-radius: 0.2rem;
}

@media (hover: hover) and (pointer: fine) {
  .toc__link:hover {
    color: var(--toc-accent);
  }
}

.toc__rail {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.toc__track {
  fill: none;
  stroke: color-mix(in srgb, currentColor 18%, transparent);
  stroke-width: 1.25;
}

.toc__track--active {
  stroke: var(--toc-accent);
}

.toc__dot {
  position: absolute;
  inset: 0 auto auto 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--toc-accent);
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .toc__link {
    transition: none;
  }
}
</style>
