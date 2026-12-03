<script setup lang="ts">
import { projectVariation } from '~/components/projects/projectLayout'
import ProjectCard from '~/components/projects/RepoCard.vue'
import { useProjectArrangement } from '~/components/projects/useProjectArrangement'
import { useProjectCanvas } from '~/components/projects/useProjectCanvas'
import { useProjectPreviews } from '~/components/projects/useProjectPreviews'
import projects from '~/data/projects.json'
import type { Repo } from '~/types'

const projectCards = new Map<number, { group: string; repo: Repo }>()
for (const [group, repos] of Object.entries<Repo[]>(projects)) {
  for (const repo of repos) {
    if (!projectCards.has(repo.id)) projectCards.set(repo.id, { group, repo })
  }
}
const featuredNames = ['zyyv.dev', 'magic-color', 'unocss']
const cards = [...projectCards.values()].map(({ group, repo }) => {
  const rank = featuredNames.indexOf(repo.name)
  const featured = rank >= 0
  return {
    group,
    repo,
    featured,
    rank: featured ? rank : featuredNames.length,
    width: featured ? 248 : Math.round(196 + projectVariation(repo.id) * 34),
    angle: Number(((projectVariation(repo.id ^ 0x7f4a7c15) - 0.5) * 8).toFixed(2)),
  }
})

const viewport = useTemplateRef<HTMLElement>('viewport')
const tiles = useTemplateRef<HTMLElement[]>('tiles')
const { active, board, layout, settled, finishArrangement } = useProjectArrangement(
  viewport,
  tiles,
  cards,
)

const {
  canvasStyle,
  panning,
  scale,
  canZoomIn,
  canZoomOut,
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
} = useProjectCanvas(viewport, board, [useTemplateRef('heading'), useTemplateRef('tools')], active)
const previews = useProjectPreviews(viewport, tiles, settled, panning)

const boardSize = computed(() =>
  layout.value
    ? { width: layout.value.width + 'px', height: layout.value.height + 'px' }
    : undefined,
)

function handleWheel(event: WheelEvent) {
  if (active.value) finishArrangement()
  moveWithWheel(event)
}

function handleFocus(event: FocusEvent) {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
    finishArrangement()
  }
  revealFocusedCard(event)
}

watch(
  panning,
  (dragging) => {
    if (dragging) finishArrangement()
  },
  { flush: 'sync' },
)
</script>

<template>
  <section
    class="projects"
    :class="{ 'has-canvas': active && cards.length }"
    aria-labelledby="projects-title"
    data-ui
    @focusin="handleFocus"
  >
    <!-- <header ref="heading" class="projects__heading">
      <h1 id="projects-title">Projects</h1>
      <p>Tools and small experiments made to solve real problems.</p>
    </header> -->

    <div
      v-if="cards.length"
      ref="viewport"
      class="projects__viewport"
      :class="{ 'is-active': active, 'is-panning': panning }"
      :style="canvasStyle"
      role="group"
      aria-label="Project canvas"
      tabindex="0"
      :aria-describedby="active ? 'projects-controls-help' : undefined"
      @wheel="handleWheel"
      @pointerdown="startPointer"
      @pointermove="movePointer"
      @pointerup="endPointer"
      @pointercancel="endPointer"
      @lostpointercapture.self="endPointer"
      @pointerleave="leavePointer"
      @click.capture="preventDragClick"
      @auxclick.capture="preventDragClick"
      @dragstart.prevent
      @keydown="useKeyboard"
    >
      <div
        ref="board"
        class="projects__board"
        :class="{ 'is-arranged': layout }"
        :style="boardSize"
      >
        <div
          v-for="{ group, repo, featured, width, angle } in cards"
          :key="repo.id"
          v-memo="[layout, previews.has(repo.id)]"
          ref="tiles"
          class="projects__tile"
          :class="{ 'is-featured': featured }"
          :data-project-id="repo.id"
          :data-project-preview="repo.homepage?.trim() ? '' : undefined"
          :style="{
            '--tile-width': width + 'px',
            '--tile-angle': angle + 'deg',
            left: (layout?.positions.get(repo.id)?.left ?? 0) + 'px',
            top: (layout?.positions.get(repo.id)?.top ?? 0) + 'px',
          }"
        >
          <ProjectCard
            :repo="repo"
            :group="group"
            :featured="featured"
            :preview-enabled="previews.has(repo.id)"
          />
        </div>
      </div>
    </div>

    <div v-else class="projects__empty">
      <h2>No projects listed</h2>
      <a
        href="https://github.com/zyyv"
        target="_blank"
        rel="noreferrer"
        data-cuelume-hover="tick"
        data-cuelume-toggle="scan"
        >Find my latest work on GitHub</a
      >
    </div>

    <div
      v-if="active && cards.length"
      ref="tools"
      class="projects__tools"
      @click.capture="finishArrangement"
    >
      <p id="projects-controls-help" class="sr-only">
        Arrow keys pan the canvas. Plus and minus zoom. Home fits all projects in view.
      </p>
      <div class="projects__controls site-glass" role="group" aria-label="Canvas zoom">
        <div class="projects__stepper">
          <button
            type="button"
            :disabled="!canZoomOut"
            aria-label="Zoom out"
            title="Zoom out"
            data-cuelume-hover="tick"
            data-cuelume-toggle="pulse"
            @click="zoomOut"
          >
            <i i-hugeicons:minus-sign aria-hidden="true" />
          </button>
          <span class="projects__zoom">{{ Math.round(scale * 100) }}%</span>
          <button
            type="button"
            :disabled="!canZoomIn"
            aria-label="Zoom in"
            title="Zoom in"
            data-cuelume-hover="tick"
            data-cuelume-toggle="pulse"
            @click="zoomIn"
          >
            <i i-hugeicons:plus-sign aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          class="projects__fit"
          title="Fit all projects"
          aria-label="Fit all projects"
          data-cuelume-hover="tick"
          data-cuelume-toggle="droplet"
          @click="fitProjects()"
        >
          <i i-hugeicons:fit-to-screen aria-hidden="true" />
          Fit all
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.projects {
  --canvas-card: #faf8f3;
  --canvas-ink: #24231f;
  --canvas-gutter: clamp(1rem, 2.5vw, 2.5rem);
  position: relative;
  display: flex;
  height: calc(100dvh - var(--site-header-height));
  flex-direction: column;
}

:global(.dark .projects) {
  --canvas-card: #262a31;
  --canvas-ink: #eeeae2;
}

.projects.has-canvas {
  height: 100dvh;
  margin-block-start: calc(-1 * var(--site-header-height));
  isolation: isolate;
}

.projects__heading {
  padding: 1rem var(--canvas-gutter);
}

.projects__heading h1 {
  margin: 0;
  font-size: clamp(1.75rem, 2.5vw, 2.5rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.06em;
}

.projects__heading p {
  margin: 0.4rem 0 0;
  font-size: 0.9rem;
  line-height: 1.5;
}

.has-canvas .projects__heading {
  position: absolute;
  z-index: 1;
  inset: var(--site-header-height) 0 auto;
  pointer-events: none;
}

.projects__viewport {
  position: relative;
  min-height: 0;
  flex: 1;
  overflow: auto;
  padding: 1rem;
  color: var(--canvas-ink);
}

.projects__viewport.is-active {
  position: absolute;
  inset: 0;
  overflow: clip;
  padding: 0;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.projects__board {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 1rem;
  max-width: 85rem;
  margin-inline: auto;
}

.projects__tile {
  --tile-display-width: var(--tile-width);
  width: min(calc(100vw - 2rem), var(--tile-display-width));
}

.is-active .projects__board {
  position: absolute;
  top: 50%;
  left: 50%;
  max-width: none;
  margin: 0;
  transform: translate(-50%, -50%) translate3d(var(--canvas-x), var(--canvas-y), 0)
    scale(var(--canvas-scale));
}

.is-arranged .projects__tile {
  position: absolute;
  transform: rotate(var(--tile-angle));
}

@media (max-width: 37.49rem) {
  .projects__tile {
    --tile-display-width: calc(var(--tile-width) * 0.85);
  }

  .projects__tile.is-featured {
    --tile-display-width: calc(var(--tile-width) * 0.92);
  }
}

.projects__viewport.is-panning,
.is-panning :deep(a) {
  cursor: grabbing;
}

.projects__tools {
  position: absolute;
  z-index: 1;
  inset: auto 0 0;
  display: flex;
  justify-content: flex-end;
  padding: 0.75rem var(--canvas-gutter) max(0.75rem, env(safe-area-inset-bottom));
  pointer-events: none;
}

.projects__controls {
  --control-size: 2.5rem;
  display: flex;
  align-items: center;
  gap: 0.1875rem;
  padding: 0.1875rem;
  border-radius: 999px;
  color: var(--canvas-ink);
  font-size: 0.8rem;
  pointer-events: auto;
}

.projects__stepper {
  display: grid;
  grid-template-columns: var(--control-size) minmax(2.75rem, auto) var(--control-size);
  align-items: center;
  border-radius: inherit;
  background-color: color-mix(in srgb, currentColor 5%, transparent);
}

.projects__controls button {
  display: inline-grid;
  min-width: var(--control-size);
  min-height: var(--control-size);
  place-items: center;
  padding: 0 0.4rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.projects__controls button:disabled {
  opacity: 0.42;
  cursor: default;
}

.projects__controls i {
  width: 0.9rem;
  height: 0.9rem;
}

.projects__controls .projects__fit {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding-inline: 0.6rem 0.72rem;
  font-weight: 650;
  white-space: nowrap;
}

.projects__zoom {
  text-align: center;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.projects__empty {
  padding: 1rem var(--canvas-gutter);
}

@media (pointer: coarse) {
  .projects__controls {
    --control-size: 2.75rem;
  }
}

@media (hover: hover) and (pointer: fine) {
  .projects__controls button:not(:disabled):hover {
    background-color: color-mix(in srgb, currentColor 10%, transparent);
  }

  .projects__controls .projects__fit:hover {
    background-color: var(--glass-base);
  }
}
</style>
