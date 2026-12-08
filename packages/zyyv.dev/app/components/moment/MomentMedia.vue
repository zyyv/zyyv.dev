<script setup lang="ts">
import { getSiteOrigin } from '@zyyv/ui/site'
import { play } from 'cuelume'
import type { MomentAttachment } from '#shared/types/moment'

const { attachments, eager = false } = defineProps<{
  attachments: MomentAttachment[]
  eager?: boolean
}>()

const track = useTemplateRef<HTMLElement>('track')
const trackId = useId()
const activeIndex = shallowRef(0)
const nearViewport = shallowRef(false)
const multiple = computed(() => attachments.length > 1)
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

function syncSlide() {
  const viewport = track.value
  if (!multiple.value || !viewport?.clientWidth) return

  const end = viewport.scrollWidth - viewport.clientWidth
  const slides = viewport.querySelectorAll<HTMLElement>('.moment-media__slide')
  let next = 0
  let shortestDistance = Infinity
  for (const [index, slide] of slides.entries()) {
    const distance = Math.abs(viewport.scrollLeft - Math.min(slide.offsetLeft, end))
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
  const slide = viewport?.children[activeIndex.value + direction]
  if (slide instanceof HTMLElement) viewport?.scrollTo({ left: slide.offsetLeft })
}
</script>

<template>
  <div class="moment-media" :class="{ 'moment-media--carousel': multiple }">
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
            loading="lazy"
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
        />
      </div>
    </div>

    <div v-if="multiple" class="moment-media__navigation">
      <button
        type="button"
        class="moment-media__step"
        aria-label="Previous attachment"
        :aria-controls="trackId"
        :disabled="activeIndex === 0"
        data-cuelume-hover="tick"
        @click="moveSlide(-1)"
      >
        <i class="i-hugeicons:arrow-left-01" aria-hidden="true" />
      </button>
      <span class="moment-media__position" role="status"
        >{{ activeIndex + 1 }} / {{ attachments.length }}</span
      >
      <button
        type="button"
        class="moment-media__step"
        aria-label="Next attachment"
        :aria-controls="trackId"
        :disabled="activeIndex === attachments.length - 1"
        data-cuelume-hover="tick"
        @click="moveSlide(1)"
      >
        <i class="i-hugeicons:arrow-right-01" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.moment-media {
  margin-block-start: 0.85rem;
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
  flex: 0 0 82%;
  min-inline-size: 0;
  block-size: min(65cqi, 62svh, 25rem);
  scroll-snap-align: start;
  scroll-snap-stop: always;
}

.moment-media--carousel .moment-media__slide--video {
  flex-basis: 88%;
}

.moment-media--carousel :is(.moment-media__image-link, img, video) {
  inline-size: 100%;
  block-size: 100%;
}

.moment-media__navigation {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.2rem;
  margin-block-start: 0.2rem;
  color: var(--post-muted);
}

.moment-media__position {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.moment-media__step {
  display: grid;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--post-heading);
  cursor: pointer;
}

.moment-media__step:disabled {
  opacity: 0.32;
  cursor: default;
}

@media (hover: hover) and (pointer: fine) {
  .moment-media__step:not(:disabled):hover {
    color: var(--post-link-hover);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .moment-media--carousel .moment-media__track {
    scroll-behavior: smooth;
  }
}
</style>
