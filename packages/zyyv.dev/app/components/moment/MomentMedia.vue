<script setup lang="ts">
import { getSiteOrigin } from '@zyyv/ui/site'
import { play } from 'cuelume'
import type { MomentAttachment } from '#shared/types/moment'
import { useMomentVideoPlayback } from './useMomentVideoPlayback'

const { attachments, eager = false } = defineProps<{
  attachments: MomentAttachment[]
  eager?: boolean
}>()

const track = useTemplateRef<HTMLElement>('track')
const trackId = useId()
const activeIndex = shallowRef(0)
const nearViewport = shallowRef(false)
const multiple = computed(() => attachments.length > 1)
const hasVideo = computed(() => attachments.some(({ type }) => type === 'video'))
const { registerPost, schedulePlayback, handlePlay } = useMomentVideoPlayback()
const mediaUrl = (id: string) => `https://admin.zyyv.dev/api/moment-media/${id}`
const photoUrl = (id: string) =>
  `${getSiteOrigin('photos', false)}/?photo=${encodeURIComponent(id)}`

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
  play('page')
}

function moveSlide(direction: -1 | 1) {
  const viewport = track.value
  if (!viewport) return
  const index = activeIndex.value + direction
  const slide = viewport.children[index]
  if (slide instanceof HTMLElement) viewport.scrollTo({ left: slideOffset(viewport, slide, index) })
}
</script>

<template>
  <div class="moment-media" :class="{ 'moment-media--carousel': multiple }">
    <div class="moment-media__viewport">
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
          <a
            v-if="attachment.type === 'image'"
            :href="attachment.photoId ? photoUrl(attachment.photoId) : mediaUrl(attachment.id)"
            :aria-label="
              attachment.photoId
                ? `View photo details: ${attachment.alt || index + 1}`
                : attachment.alt
                  ? `Open image: ${attachment.alt}`
                  : `Open image ${index + 1}`
            "
            target="_blank"
            rel="noopener noreferrer"
            :data-cuelume-toggle="attachment.photoId ? 'page' : 'scan'"
            class="moment-media__image-link"
          >
            <img
              :src="attachment.thumbnailUrl ?? mediaUrl(attachment.id)"
              :alt="attachment.alt"
              :loading="eager && index === 0 ? 'eager' : 'lazy'"
              decoding="async"
            />
          </a>
          <video
            v-else
            :src="mediaUrl(attachment.id)"
            :aria-label="attachment.alt || `Video ${index + 1}`"
            controls
            playsinline
            :preload="index === activeIndex && (eager || nearViewport) ? 'metadata' : 'none'"
            @play="handlePlay"
          />
        </div>
      </div>

      <button
        v-if="multiple"
        type="button"
        class="moment-media__step moment-media__step--previous"
        aria-label="Previous attachment"
        :aria-controls="trackId"
        :disabled="activeIndex === 0"
        data-cuelume-hover="tick"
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
        data-cuelume-hover="tick"
        @click="moveSlide(1)"
      >
        <i class="i-hugeicons:arrow-right-01" aria-hidden="true" />
      </button>
    </div>
    <span v-if="multiple" class="sr-only" role="status">
      Attachment {{ activeIndex + 1 }} of {{ attachments.length }}
    </span>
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
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--post-muted) 24%, transparent);
  border-radius: 0.5rem;
  background-color: color-mix(in srgb, var(--post-heading) 6%, transparent);
}

.moment-media__image-link,
.moment-media__slide :is(img, video) {
  display: block;
}

.moment-media__slide :is(img, video) {
  block-size: auto;
  max-inline-size: 100%;
  max-block-size: min(68svh, 35rem);
  object-fit: contain;
}

.moment-media:not(.moment-media--carousel) .moment-media__slide:not(.moment-media__slide--video) {
  inline-size: fit-content;
  max-inline-size: 100%;
}

.moment-media__slide img {
  aspect-ratio: auto 3 / 2;
}

.moment-media__slide video {
  inline-size: 100%;
  aspect-ratio: auto 16 / 9;
  background-color: #111;
}

.moment-media--carousel .moment-media__track {
  position: relative;
  display: flex;
  gap: 0.5rem;
  container-type: inline-size;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.moment-media--carousel .moment-media__slide {
  flex: 0 0 72%;
  min-inline-size: 0;
  block-size: min(65cqi, 62svh, 25rem);
  scroll-snap-align: center;
  scroll-snap-stop: always;
}

.moment-media--carousel .moment-media__slide--video {
  flex-basis: 82%;
}

.moment-media--carousel .moment-media__slide:first-child {
  scroll-snap-align: start;
}

.moment-media--carousel .moment-media__slide:last-child {
  scroll-snap-align: end;
}

.moment-media--carousel :is(.moment-media__image-link, img, video) {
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
  border-radius: 0.65rem;
  background-color: transparent;
  color: #fff;
  opacity: 0;
  pointer-events: none;
  translate: 0 -50%;
  cursor: pointer;
  -webkit-backdrop-filter: blur(10px) brightness(0.78);
  backdrop-filter: blur(10px) brightness(0.78);
}

.moment-media__step--previous {
  inset-inline-start: 0.5rem;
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
