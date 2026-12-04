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
const { active, board, layout, masonry, settled, finishArrangement, toggleLayout } =
  useProjectArrangement(viewport, tiles, cards)

const {
  panning,
  wheelZooming,
  zoomPercent,
  canZoomIn,
  canZoomOut,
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
} = useProjectCanvas(viewport, board, useTemplateRef('tools'), active)
const layoutAction = computed(() =>
  masonry.value ? 'Switch to circular layout' : 'Switch to masonry layout',
)
const previewRequested = shallowRef(false)
const canvasMoving = computed(() => panning.value || wheelZooming.value || !settled.value)
const previews = useProjectPreviews(viewport, tiles, previewRequested, settled, canvasMoving)

const boardSize = computed(() =>
  layout.value
    ? { width: layout.value.width + 'px', height: layout.value.height + 'px' }
    : undefined,
)

function prepareCanvas() {
  previewRequested.value = true
  finishArrangement()
}

function handleWheel(event: WheelEvent) {
  if (active.value) prepareCanvas()
  moveWithWheel(event)
}

function handlePointerDown(event: PointerEvent) {
  previewRequested.value = true
  startPointer(event)
}

function handleFocus(event: FocusEvent) {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
    prepareCanvas()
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
    :class="{ 'has-canvas': cards.length }"
    aria-labelledby="projects-title"
    data-ui
    @focusin="handleFocus"
  >
    <h1 id="projects-title" class="sr-only">Projects</h1>

    <div
      v-if="cards.length"
      ref="viewport"
      class="projects__viewport"
      :class="{ 'is-active': active, 'is-panning': panning, 'is-zooming': wheelZooming }"
      role="group"
      aria-label="Project canvas"
      tabindex="0"
      :aria-describedby="active ? 'projects-controls-help' : undefined"
      @wheel="handleWheel"
      @pointerdown="handlePointerDown"
      @pointermove.passive="movePointer"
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
        v-memo="[layout, previews]"
        ref="board"
        class="projects__board"
        :class="{ 'is-arranged': layout, 'is-masonry': masonry }"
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
            '--tile-top': (layout?.positions.get(repo.id)?.top ?? 0) + 'px',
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
      @click.capture="previewRequested = true"
    >
      <p id="projects-controls-help" class="sr-only">
        Arrow keys pan the canvas. Plus and minus zoom. Home fits all projects in view.
      </p>
      <div class="projects__controls site-glass" role="group" aria-label="Canvas controls">
        <button
          type="button"
          class="projects__layout"
          :title="layoutAction"
          :aria-label="layoutAction"
          data-cuelume-hover="tick"
          data-cuelume-toggle="toggle"
          @click="toggleLayout(resetCamera)"
        >
          <i
            :class="masonry ? 'i-hugeicons:layout-04' : 'i-hugeicons:circle-dot-dashed'"
            aria-hidden="true"
          />
        </button>
        <div class="projects__stepper" @click.capture="finishArrangement">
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
          <span class="projects__zoom">{{ zoomPercent }}%</span>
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
          @click.capture="finishArrangement"
          @click="fitProjects()"
        >
          <i i-hugeicons:center-focus aria-hidden="true" />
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

.projects__viewport {
  position: absolute;
  inset: 0;
  overflow: auto;
  color: var(--canvas-ink);
}

.projects__viewport.is-active {
  overflow: clip;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.projects__board {
  position: absolute;
  top: 0;
  left: 50%;
  display: flex;
  width: min(calc(100% - 2rem), 85rem);
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 1rem;
  transform: translate(-50%, calc(var(--site-header-height) + 1rem));
}

.projects__tile {
  --tile-display-width: var(--tile-width);
  width: min(calc(100vw - 2rem), var(--tile-display-width));
}

.is-active .projects__board {
  top: 50%;
  transform: translate(-50%, -50%);
  transform-origin: center;
}

.projects__board.is-masonry {
  --tile-inset: calc(var(--site-header-height) + 1rem);
  --tile-rotation: 0deg;
  box-sizing: content-box;
  padding-block-start: var(--tile-inset);
}

.projects__viewport:is(.is-panning, .is-zooming) .projects__board {
  will-change: transform;
}

.is-panning .projects__board {
  pointer-events: none;
}

.is-arranged .projects__tile {
  position: absolute;
  top: calc(var(--tile-top) + var(--tile-inset, 0px));
  transform: rotate(var(--tile-rotation, var(--tile-angle)));
}

@media (max-width: 37.49rem) {
  .projects__tile {
    --tile-display-width: calc(var(--tile-width) * 0.85);
  }

  .projects__tile.is-featured {
    --tile-display-width: calc(var(--tile-width) * 0.92);
  }
}

.projects__viewport.is-panning {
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

.projects__fit i,
.projects__layout i {
  width: 1.125rem;
  height: 1.125rem;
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
