<script setup lang="ts">
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import PostComments from '~/components/posts/PostComments.vue'
import '~/styles/prose.css'

definePageMeta({
  key: (route) => route.path,
})

const route = useRoute()
const initialDocument = import.meta.server || useNuxtApp().isHydrating
const segments = route.params.slug
const slug = (Array.isArray(segments) ? segments.join('/') : (segments ?? '')).replace(/\/+$/, '')
const encodedSlug = slug.split('/').map(encodeURIComponent).join('/')

const { data, error, status } = await useAsyncData(
  `post-/posts/${slug}`,
  (_app, { signal }) => $fetch(`/api/posts/${encodedSlug}`, { signal }),
  { lazy: !route.hash },
)

function postError() {
  return createError({
    statusCode: error.value?.statusCode ?? 404,
    message: error.value?.statusMessage || 'Post not found',
  })
}

if (error.value || (import.meta.server && !data.value)) throw postError()
watch(status, (state) => {
  if (state === 'error' || (state === 'success' && !data.value)) showError(postError())
})

const post = computed(() => data.value?.post)
const readingMinutes = computed(() => data.value?.readingMinutes)
const tocLinks = computed(() => post.value?.body?.toc?.links ?? [])
const publishedAt = computed(() => (post.value ? new Date(post.value.date).toISOString() : ''))
const canonicalUrl = `https://zyyv.dev/posts/${encodedSlug}`

useSeoMeta({
  title: () => (post.value ? `${post.value.title} - Chris` : 'Post - Chris'),
  description: () => post.value?.description,
  ogType: 'article',
  ogTitle: () => post.value?.title,
  ogDescription: () => post.value?.description,
  ogImage: 'https://zyyv.dev/og.png#1',
  ogUrl: canonicalUrl,
  articlePublishedTime: () => publishedAt.value || undefined,
  articleTag: () => post.value?.tags,
  twitterTitle: () => post.value?.title,
  twitterDescription: () => post.value?.description,
  twitterImage: 'https://zyyv.dev/og.png#1',
})

useHead(() => ({
  htmlAttrs: { lang: post.value?.lang },
  link: [{ rel: 'canonical', href: canonicalUrl }],
}))
</script>

<template>
  <SiteLoading
    class="post-loading"
    :active="!post && (status === 'idle' || status === 'pending')"
    variant="post"
    label="Loading post…"
  >
    <article
      v-if="post"
      class="post-page interior-shell"
      :data-post-appear="initialDocument ? '' : undefined"
    >
      <Back to="/posts" label="Back" class="post-back" />

      <div>
        <MotionRevealGroup as="header" class="post-header">
          <div class="post-header__meta select-none">
            <time data-motion-reveal :datetime="publishedAt">
              {{ useDateFormat(post.date, 'MMMM DD, YYYY', { locales: 'en-US' }) }}
            </time>
            <span data-motion-reveal>{{ readingMinutes }} min read</span>
            <span data-motion-reveal>{{ post.lang }}</span>
          </div>

          <h1 data-motion-reveal>{{ post.title }}</h1>
          <p data-motion-reveal class="post-header__description">{{ post.description }}</p>

          <ul class="post-header__tags select-none" aria-label="Article tags">
            <li v-for="tag in post.tags" :key="tag" data-motion-reveal>{{ tag }}</li>
          </ul>
        </MotionRevealGroup>

        <MotionRevealGroup
          :key="post.path"
          class="post-body prose dark:prose-invert"
          block-selector=":scope > .post-content > :not(script, style, template)"
        >
          <ContentRenderer :value="post" class="post-content" />
        </MotionRevealGroup>

        <PostComments
          :key="post.path"
          :path="post.path"
          :language="post.lang"
          class="post-discussion"
        />
      </div>

      <aside v-if="tocLinks.length" class="post-toc" aria-label="Table of contents">
        <p class="select-none">On this page</p>
        <Toc :links="tocLinks" />
      </aside>
    </article>
  </SiteLoading>
</template>

<style scoped>
.post-loading :deep(> .site-loading__placeholder) {
  width: min(calc(100% - 2rem), 42rem);
  margin-inline: auto;
  padding-block-start: clamp(6.5rem, 13vw, 9.5rem);
}

.post-page {
  --post-heading-offset: calc(var(--site-header-height) + 1rem);

  max-width: 42rem;
  padding-block-start: clamp(6.5rem, 13vw, 9.5rem);
}

.post-header {
  padding-block-end: clamp(3.25rem, 7vw, 5.5rem);
  border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}

.post-header__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1.5rem;
  color: var(--post-muted);
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.post-header h1 {
  max-width: 18ch;
  margin: 1.3rem 0 0;
  color: var(--post-heading);
  font-family: 'DM Sans', sans-serif;
  font-size: clamp(2.125rem, 1.35rem + 4.1vw, 4.5rem);
  font-weight: 500;
  line-height: 1.04;
  letter-spacing: -0.05em;
  text-wrap: balance;
}

.post-header__description {
  max-width: 52ch;
  margin: 1.5rem 0 0;
  color: var(--post-muted);
  font-size: clamp(1rem, 0.9rem + 0.5vw, 1.1875rem);
  line-height: 1.6;
  text-wrap: pretty;
}

.post-header__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 1.75rem 0 0;
  padding: 0;
  list-style: none;
}

.post-header__tags li {
  padding: 0.24rem 0.5rem;
  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  border-radius: 0.2rem;
  color: var(--post-muted);
  font-size: 0.75rem;
}

.post-body {
  max-width: none;
  padding-block: clamp(3.5rem, 8vw, 6.5rem);
}

.post-body :deep(:is(h2, h3, h4, h5, h6)[id]) {
  scroll-margin-top: var(--post-heading-offset);
}

@media (prefers-reduced-motion: no-preference) {
  .post-page[data-post-appear]
    .post-header
    :deep([data-motion-reveal]:not([data-motion-prepared])) {
    animation: post-appear 320ms cubic-bezier(0.22, 0.61, 0.36, 1) backwards;
  }

  .post-page[data-post-appear]
    .post-body
    :deep(.post-content > :nth-child(-n + 6):not(script, style, template, [data-motion-prepared])) {
    animation: post-appear 320ms cubic-bezier(0.22, 0.61, 0.36, 1) 45ms backwards;
  }

  @keyframes post-appear {
    from {
      opacity: 0;
      translate: 0 12px;
    }
  }
}

.post-toc {
  position: sticky;
  inset-block-start: var(--post-heading-offset);
  display: none;
  max-height: calc(100dvh - var(--post-heading-offset) - 2rem);
  overflow: auto;
}

.post-toc > p {
  margin: 0 0 1rem;
  color: var(--post-muted);
  font-size: 0.75rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

@media (hover: hover) and (pointer: fine) {
  .post-toc:not(:hover, :focus-within) > p,
  .post-toc:not(:hover, :focus-within) :deep(.toc__list) {
    opacity: 0;
  }
}

@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .post-toc > p,
  .post-toc :deep(.toc__list) {
    transition: opacity 240ms ease;
  }
}

.post-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  padding: 1.5rem 0 clamp(4rem, 9vw, 7rem);
  border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}

.post-footer p {
  margin: 0;
  font-size: 0.64rem;
  letter-spacing: 0.06em;
  opacity: 0.38;
  text-transform: uppercase;
}

@media (min-width: 960px) {
  .post-page {
    display: grid;
    grid-template-columns: minmax(9rem, 1fr) minmax(0, 46rem) minmax(9rem, 1fr);
    align-items: start;
    column-gap: clamp(1.25rem, 2vw, 2rem);
    width: min(calc(100% - 2rem), 72rem);
    max-width: none;
  }

  .post-page > .post-back {
    justify-self: end;
    margin-block-end: 0;
    background-color: transparent;
    translate: none;
  }

  .post-page .post-discussion {
    max-width: none;
  }

  .post-toc {
    display: block;
  }
}
</style>
