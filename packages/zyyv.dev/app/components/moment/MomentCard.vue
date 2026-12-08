<script setup lang="ts">
import type { Moment } from '#shared/types/moment'

const { moment, detail = false } = defineProps<{ moment: Moment; detail?: boolean }>()
const card = useTemplateRef<HTMLElement>('card')
const preloadVideo = shallowRef(detail)
const { stop } = useIntersectionObserver(
  card,
  ([entry]) => {
    if (!entry?.isIntersecting) return
    preloadVideo.value = true
    stop()
  },
  { rootMargin: '160px' },
)
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
const date = computed(() => dateFormat.format(new Date(moment.createdAt)))
const path = computed(() => `/moment/${moment.id}`)
const mediaUrl = (id: string) => `https://admin.zyyv.dev/api/moment-media/${id}`
</script>

<template>
  <article ref="card" class="moment-card">
    <div class="moment-card__avatar"><SiteAvatar placement="header" /></div>
    <div class="moment-card__content">
      <header class="moment-card__byline">
        <span class="moment-card__author">Chris</span>
        <span>@zyyv</span>
        <span aria-hidden="true">·</span>
        <time v-if="detail" :datetime="moment.createdAt">{{ date }}</time>
        <NuxtLink v-else :to="path" class="moment-card__date" data-cuelume-toggle="page">
          <time :datetime="moment.createdAt">{{ date }}</time>
        </NuxtLink>
      </header>
      <p v-if="moment.body" class="moment-card__body">{{ moment.body }}</p>
      <div v-if="moment.media.length" class="moment-card__media" :data-count="moment.media.length">
        <template v-for="(attachment, index) in moment.media" :key="attachment.id">
          <a
            v-if="attachment.type === 'image'"
            :href="mediaUrl(attachment.id)"
            :aria-label="
              attachment.alt ? `Open image: ${attachment.alt}` : `Open image ${index + 1}`
            "
            target="_blank"
            rel="noopener noreferrer"
            data-cuelume-toggle="scan"
            class="moment-card__asset"
          >
            <img
              :src="mediaUrl(attachment.id)"
              :alt="attachment.alt"
              loading="lazy"
              decoding="async"
            />
          </a>
          <video
            v-else
            class="moment-card__asset"
            :src="mediaUrl(attachment.id)"
            :aria-label="attachment.alt || `Video ${index + 1}`"
            controls
            playsinline
            :preload="preloadVideo ? 'metadata' : 'none'"
          />
        </template>
      </div>
      <NuxtLink
        v-if="!detail"
        :to="`${path}#comments`"
        class="moment-card__comment"
        data-cuelume-toggle="page"
      >
        <i class="i-hugeicons:bubble-chat" aria-hidden="true" /> Comments
      </NuxtLink>
    </div>
  </article>
</template>

<style scoped>
.moment-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: clamp(0.7rem, 3vw, 1rem);
  padding: clamp(1.15rem, 4vw, 1.65rem) 0;
  border-block-start: 1px solid color-mix(in srgb, currentColor 13%, transparent);
}

.moment-card__avatar :deep(.site-avatar) {
  width: clamp(2.2rem, 9vw, 2.85rem);
  height: clamp(2.2rem, 9vw, 2.85rem);
}

.moment-card__byline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.15rem 0.45rem;
  color: var(--post-muted);
  font-size: 0.825rem;
}

.moment-card__author {
  color: var(--post-heading);
  font-size: 0.95rem;
  font-weight: 650;
}

.moment-card__date,
.moment-card__comment {
  color: inherit;
  text-decoration: none;
}

.moment-card__body {
  margin: 0.45rem 0 0;
  font-size: clamp(0.9375rem, 2.5vw, 1.05rem);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.moment-card__media {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.25rem;
  margin-block-start: 0.85rem;
  overflow: hidden;
  border-radius: 0.7rem;
}

.moment-card__media[data-count='1'] {
  grid-template-columns: minmax(0, 1fr);
}

.moment-card__asset {
  display: block;
  width: 100%;
  min-width: 0;
  aspect-ratio: 4 / 3;
  background: color-mix(in srgb, currentColor 8%, transparent);
  object-fit: contain;
}

.moment-card__asset img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.moment-card__media[data-count='1'] .moment-card__asset {
  aspect-ratio: 16 / 10;
}

.moment-card__media[data-count='3'] .moment-card__asset:first-child {
  grid-column: 1 / -1;
  aspect-ratio: 16 / 9;
}

.moment-card__comment {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  margin-block: 0.35rem -0.55rem;
  color: var(--post-muted);
  font-size: 0.8125rem;
}

.moment-card__comment i {
  font-size: 1rem;
}

@media (hover: hover) and (pointer: fine) {
  .moment-card__date:hover,
  .moment-card__comment:hover {
    color: var(--post-heading);
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }
}
</style>
