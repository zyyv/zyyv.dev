<script setup lang="ts">
import type { MomentAttachment } from '#shared/types/moment'
import MomentMediaPreview from './MomentMediaPreview.vue'
import { momentMediaUrl } from './momentMediaUrl'
import MomentVideoPlayer from './MomentVideoPlayer.vue'
import { useMomentVideoPlayback } from './useMomentVideoPlayback'

const { attachments, eager = false } = defineProps<{
  attachments: MomentAttachment[]
  eager?: boolean
}>()

const track = useTemplateRef<HTMLElement>('track')
const trackId = useId()
const activeIndex = shallowRef(0)
const previewIndex = shallowRef<number>()
const previewOrigin = shallowRef<DOMRectReadOnly>()
const nearViewport = shallowRef(false)
const multiple = computed(() => attachments.length > 1)
const hasVideo = computed(() => attachments.some(({ type }) => type === 'video'))
const { registerPost, schedulePlayback, handlePlay } = useMomentVideoPlayback()
let previewTrigger: HTMLButtonElement | undefined

const { stop } = useIntersectionObserver(
  track,
  ([entry]) => {
    if (!entry?.isIntersecting) return
    nearViewport.value = true
    stop()
  },
  { rootMargin: '160px' },
)

watch(
  [track, hasVideo],
  ([viewport, containsVideo], _, onCleanup) => {
    const post = viewport?.closest('article')
    if (!post || !viewport || !containsVideo) return
    onCleanup(
      registerPost(
        post,
        viewport,
        () => viewport.children[activeIndex.value]?.querySelector('video') ?? undefined,
      ),
    )
  },
  { flush: 'post' },
)

watch([activeIndex, () => attachments], schedulePlayback, { flush: 'post' })

function openPreview(event: MouseEvent, index: number) {
  if (event.currentTarget instanceof HTMLButtonElement) previewTrigger = event.currentTarget
  previewOrigin.value = track.value?.children[index]
    ?.querySelector('img, video')
    ?.getBoundingClientRect()
  previewIndex.value = index
}

function closePreview() {
  previewIndex.value = undefined
  previewOrigin.value = undefined
  previewTrigger?.focus({ preventScroll: true })
  previewTrigger = undefined
}

function slideOffset(viewport: HTMLElement, slide: HTMLElement, index: number) {
  const end = viewport.scrollWidth - viewport.clientWidth
  if (index === 0) return 0
  if (index === attachments.length - 1) return end
  return Math.min(
    end,
    Math.max(0, slide.offsetLeft - (viewport.clientWidth - slide.offsetWidth) / 2),
  )
}

function syncSlide() {
  const viewport = track.value
  if (!multiple.value || !viewport?.clientWidth) return

  const slides = viewport.querySelectorAll<HTMLElement>('.moment-media__slide')
  let next = 0
  let shortestDistance = Infinity
  for (const [index, slide] of slides.entries()) {
    const distance = Math.abs(viewport.scrollLeft - slideOffset(viewport, slide, index))
    if (distance < shortestDistance) {
      shortestDistance = distance
      next = index
    }
  }
  if (next === activeIndex.value) return

  slides[activeIndex.value]?.querySelector('video')?.pause()
  activeIndex.value = next
}

function moveSlide(direction: -1 | 1) {
  const viewport = track.value
  if (!viewport) return
  const index = activeIndex.value + direction
  const slide = viewport.children[index]
  if (slide instanceof HTMLElement) viewport.scrollTo({ left: slideOffset(viewport, slide, index) })
}

// Keep native scrolling and snapping until the gesture points past either end.
function atScrollEdge(viewport: HTMLElement, deltaX: number) {
  return deltaX < 0
    ? viewport.scrollLeft <= 1
    : viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1
}

function guardWheel(event: WheelEvent) {
  const viewport = track.value
  if (!viewport || !multiple.value || !event.cancelable || event.ctrlKey || event.metaKey) return
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return

  // The navigation buttons sit above the scroll container.
  if (!viewport.contains(event.target as Node) || atScrollEdge(viewport, event.deltaX)) {
    event.preventDefault()
  }
}

let touchStart: Touch | undefined
function startSwipe(event: TouchEvent) {
  touchStart = event.touches.length === 1 ? event.touches[0] : undefined
}

function guardSwipe(event: TouchEvent) {
  const viewport = track.value
  const touch = event.touches[0]
  if (
    !viewport ||
    !multiple.value ||
    !event.cancelable ||
    !touchStart ||
    !touch ||
    event.touches.length !== 1
  )
    return
  const dx = touchStart.clientX - touch.clientX
  const dy = touchStart.clientY - touch.clientY
  if (Math.abs(dx) > Math.abs(dy) && atScrollEdge(viewport, dx)) event.preventDefault()
}
</script>

<template>
  <div class="moment-media" :class="{ 'moment-media--carousel': multiple }">
    <div
      class="moment-media__viewport"
      @wheel="guardWheel"
      @touchstart.passive="startSwipe"
      @touchmove="guardSwipe"
    >
      <div
        :id="trackId"
        ref="track"
        class="moment-media__track"
        role="group"
        aria-label="Moment attachments"
        @scroll.passive="syncSlide"
      >
        <div
          v-for="(attachment, index) in attachments"
          :key="attachment.id"
          class="moment-media__slide"
          :class="{ 'moment-media__slide--video': attachment.type === 'video' }"
          :inert="index !== activeIndex"
        >
          <button
            v-if="attachment.type === 'image'"
            type="button"
            class="moment-media__image"
            :aria-label="
              attachment.alt ? `Preview image: ${attachment.alt}` : `Preview image ${index + 1}`
            "
            aria-haspopup="dialog"
            @click="openPreview($event, index)"
          >
            <img
              :src="attachment.thumbnailUrl ?? momentMediaUrl(attachment.id)"
              :alt="attachment.alt"
              :loading="eager && index === 0 ? 'eager' : 'lazy'"
              decoding="async"
            />
          </button>
          <template v-else>
            <MomentVideoPlayer
              class="moment-media__video"
              :src="momentMediaUrl(attachment.id)"
              :poster="attachment.thumbnailUrl"
              :label="attachment.alt || `Video ${index + 1}`"
              :preload="index === activeIndex && (eager || nearViewport) ? 'metadata' : 'none'"
              @play="handlePlay"
            />
            <button
              type="button"
              class="moment-media__expand"
              :aria-label="
                attachment.alt ? `Preview video: ${attachment.alt}` : `Preview video ${index + 1}`
              "
              aria-haspopup="dialog"
              @click="openPreview($event, index)"
            >
              <i class="i-hugeicons:fullscreen" aria-hidden="true" />
            </button>
          </template>
        </div>
      </div>

      <button
        v-if="multiple"
        type="button"
        class="moment-media__step moment-media__step--previous"
        aria-label="Previous attachment"
        :aria-controls="trackId"
        :disabled="activeIndex === 0"
        @click="moveSlide(-1)"
      >
        <i class="i-hugeicons:arrow-left-01" aria-hidden="true" />
      </button>
      <button
        v-if="multiple"
        type="button"
        class="moment-media__step moment-media__step--next"
        aria-label="Next attachment"
        :aria-controls="trackId"
        :disabled="activeIndex === attachments.length - 1"
        @click="moveSlide(1)"
      >
        <i class="i-hugeicons:arrow-right-01" aria-hidden="true" />
      </button>
    </div>
    <span v-if="multiple" class="sr-only" role="status">
      Attachment {{ activeIndex + 1 }} of {{ attachments.length }}
    </span>
    <MomentMediaPreview
      v-if="previewIndex !== undefined"
      :attachments="attachments"
      :initial-index="previewIndex"
      :origin="previewOrigin"
      @close="closePreview"
    />
  </div>
</template>

<style scoped>
.moment-media {
  margin-block-start: 0.85rem;
}

.moment-media__viewport {
  position: relative;
}

.moment-media__slide {
  position: relative;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--post-muted) 24%, transparent);
  border-radius: 0.5rem;
  background-color: color-mix(in srgb, var(--post-heading) 6%, transparent);
}

.moment-media__image,
.moment-media__slide img {
  display: block;
}

.moment-media__image {
  max-inline-size: 100%;
  padding: 0;
  border: 0;
  outline-offset: -3px;
  background: transparent;
  cursor: zoom-in;
}

.moment-media__slide img {
  block-size: auto;
  max-inline-size: 100%;
  max-block-size: min(68svh, 35rem);
  aspect-ratio: auto 3 / 2;
  object-fit: contain;
}

.moment-media:not(.moment-media--carousel) .moment-media__slide:not(.moment-media__slide--video) {
  inline-size: fit-content;
  max-inline-size: 100%;
}

.moment-media__expand {
  position: absolute;
  inset-block-start: 0.5rem;
  inset-inline-end: 0.5rem;
  display: grid;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  place-items: center;
  border: 0;
  border-radius: 0.5rem;
  background-color: rgb(12 12 12 / 65%);
  color: #f4f4f0;
  cursor: zoom-in;
}

/* Let slides pass over the thread while the first one lines up with the text. */
.moment-media--carousel .moment-media__viewport {
  z-index: 1;
  margin-inline-start: calc(-1 * var(--moment-content-inset));
  overflow: hidden;
  overscroll-behavior-x: none;
}

.moment-media--carousel .moment-media__track {
  position: relative;
  padding-inline-start: var(--moment-content-inset);
  display: flex;
  gap: 0.25rem;
  container-type: inline-size;
  overflow-x: auto;
  overscroll-behavior-x: none;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.moment-media--carousel .moment-media__slide {
  flex: 0 0 75%;
  min-inline-size: 0;
  background-color: color-mix(in srgb, var(--post-heading) 6%, var(--site-background-base));
  block-size: min(65cqi, 62svh, 25rem);
  scroll-snap-align: center;
  scroll-snap-stop: always;
}

.moment-media--carousel .moment-media__slide--video {
  flex-basis: 82%;
}

.moment-media--carousel .moment-media__slide:first-child {
  scroll-margin-inline-start: var(--moment-content-inset);
  scroll-snap-align: start;
}

.moment-media--carousel .moment-media__slide:last-child {
  scroll-snap-align: end;
}

.moment-media--carousel :is(.moment-media__image, img, .moment-media__video) {
  inline-size: 100%;
  block-size: 100%;
}

.moment-media--carousel img {
  object-fit: cover;
}

.moment-media__step {
  position: absolute;
  z-index: 1;
  inset-block-start: 50%;
  display: grid;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background-color: rgb(12 12 12 / 52%);
  color: #fff;
  opacity: 0;
  pointer-events: none;
  translate: 0 -50%;
  cursor: pointer;
  -webkit-backdrop-filter: blur(10px) brightness(0.78);
  backdrop-filter: blur(10px) brightness(0.78);
}

.moment-media__step--previous {
  inset-inline-start: var(--moment-content-inset);
}

.moment-media__step--next {
  inset-inline-end: 0.5rem;
}

.moment-media__step:disabled {
  visibility: hidden;
}

.moment-media__step:focus {
  opacity: 1;
  pointer-events: auto;
}

@media (hover: hover) and (pointer: fine) {
  .moment-media__viewport:hover .moment-media__step {
    opacity: 1;
    pointer-events: auto;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .moment-media__step {
    transition: opacity 140ms ease;
  }

  .moment-media--carousel .moment-media__track {
    scroll-behavior: smooth;
  }
}
</style>
