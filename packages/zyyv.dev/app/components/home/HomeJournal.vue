<script setup lang="ts">
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import type { PostPreview } from '~/types'

defineProps<{
  posts: Pick<PostPreview, 'path' | 'title' | 'description' | 'date' | 'lang'>[]
  loading: boolean
}>()

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
</script>

<template>
  <section id="recent" class="home-journal" aria-label="Recent articles" tabindex="-1">
    <SiteLoading :active="loading" variant="posts" label="Loading recent posts…">
      <ol v-if="posts.length" class="home-journal__list" role="list">
        <MotionRevealGroup
          v-for="post in posts"
          :key="post.path"
          as="li"
          class="home-journal__entry"
        >
          <NuxtLink :to="post.path" class="home-journal__post">
            <time class="select-none" :datetime="post.date" data-motion-reveal>
              {{ dateFormat.format(new Date(post.date)) }}
            </time>
            <div class="home-journal__copy">
              <h2 :lang="post.lang" data-motion-reveal>{{ post.title }}</h2>
              <p v-if="post.description" :lang="post.lang" data-motion-reveal>
                {{ post.description }}
              </p>
            </div>
          </NuxtLink>
        </MotionRevealGroup>
      </ol>
    </SiteLoading>

    <MotionRevealGroup class="home-journal__footer">
      <NuxtLink to="/posts" class="home-journal__archive" data-motion-reveal>
        All posts <i class="i-hugeicons:arrow-right-01" aria-hidden="true" />
      </NuxtLink>
    </MotionRevealGroup>
  </section>
</template>

<style scoped>
.home-journal {
  --journal-accent: #893849;
  --journal-muted: color-mix(in srgb, currentColor 72%, transparent);
  --journal-track: color-mix(in srgb, currentColor 30%, transparent);
  --journal-marker-size: 0.5rem;
  --journal-marker-center: 0.65625rem;

  display: grid;
  gap: 1.375rem;
  width: min(calc(100% - 2.5rem), 43rem);
  margin: clamp(2.75rem, 6vw, 5.5rem) auto clamp(4rem, 10vw, 8rem);
  scroll-margin-top: calc(var(--site-header-height) + 1.25rem);
}

.home-journal:where(.dark *) {
  --journal-accent: #f3a5b4;
}

.home-journal__footer {
  display: flex;
  justify-content: center;
}

.home-journal__archive {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.375rem;
  color: var(--journal-accent);
  font-size: 0.9375rem;
  font-weight: 650;
  text-decoration: none;
  white-space: nowrap;
}

.home-journal__list {
  padding: 0;
  margin: 0;
  list-style: none;
}

.home-journal__entry {
  position: relative;
  padding-inline-start: 1.5rem;
}

.home-journal__entry:not(:last-child) {
  padding-block-end: clamp(1.625rem, 4vw, 2.25rem);
}

.home-journal__entry:not(:last-child)::before {
  position: absolute;
  inset-block-start: var(--journal-marker-center);
  inset-inline-start: calc((var(--journal-marker-size) - 1px) / 2);
  inline-size: 1px;
  block-size: 100%;
  background: var(--journal-track);
  pointer-events: none;
  content: '';
}

.home-journal__entry::after {
  position: absolute;
  inset-block-start: calc(var(--journal-marker-center) - var(--journal-marker-size) / 2);
  inset-inline-start: 0;
  inline-size: var(--journal-marker-size);
  block-size: var(--journal-marker-size);
  border-radius: 50%;
  background: var(--journal-muted);
  pointer-events: none;
  content: '';
}

.home-journal__entry:first-child::after {
  background: var(--journal-accent);
}

.home-journal__post {
  display: grid;
  gap: 0.375rem;
  color: inherit;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.home-journal__copy {
  display: grid;
  gap: 0.375rem;
}

.home-journal__post h2 {
  margin: 0;
  font-size: clamp(1.375rem, 2.8vw, 1.625rem);
  font-weight: 650;
  line-height: 1.18;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.home-journal__post p {
  max-width: 56ch;
  margin: 0;
  color: var(--journal-muted);
  font-size: 0.875rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.home-journal__post time {
  color: var(--journal-muted);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

@media (hover: hover) and (pointer: fine) {
  .home-journal__archive:hover,
  .home-journal__post:hover h2 {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }
}

@media (min-width: 40rem) {
  .home-journal {
    --journal-marker-center: 0.90625rem;
  }

  .home-journal__post {
    grid-template-columns: 6rem minmax(0, 1fr);
    align-items: start;
    column-gap: clamp(1.25rem, 3vw, 2rem);
  }

  .home-journal__post time {
    margin-block-start: 0.25rem;
  }
}
</style>
