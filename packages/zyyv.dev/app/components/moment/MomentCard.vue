<script setup lang="ts">
import type { Moment } from '#shared/types/moment'
import MomentMedia from './MomentMedia.vue'

const { moment, detail = false } = defineProps<{ moment: Moment; detail?: boolean }>()
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
const date = computed(() => dateFormat.format(new Date(moment.createdAt)))
const path = computed(() => `/moment/${moment.id}`)
const markdownOptions = {
  remark: { plugins: { 'remark-mdc': false } },
  rehype: {
    options: { allowDangerousHtml: false },
    plugins: { 'rehype-raw': false },
  },
} as const
</script>

<template>
  <article class="moment-card">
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
      <div v-if="moment.body" class="moment-card__body post-body prose dark:prose-invert">
        <MDC
          v-slot="{ body, error }"
          :value="moment.body"
          :cache-key="`moment-markdown:${moment.id}`"
          :parser-options="markdownOptions"
        >
          <ContentRenderer v-if="body" :value="body" />
          <p v-else-if="error" class="whitespace-pre-wrap">{{ moment.body }}</p>
        </MDC>
      </div>
      <MomentMedia
        v-if="moment.media.length"
        :key="moment.id"
        :attachments="moment.media"
        :eager="detail"
      />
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
  margin-block-start: 0.45rem;
  overflow-wrap: anywhere;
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
