<script setup lang="ts">
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import type { PostPreview } from '~/types'

defineProps<{
  posts: Pick<PostPreview, 'path' | 'title' | 'description' | 'date' | 'lang'>[]
}>()

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
</script>

<template>
  <section class="home-journal" aria-labelledby="recent">
    <div class="home-journal__posts">
      <MotionRevealGroup as="header" class="home-journal__header">
        <h2 id="recent" tabindex="-1" data-motion-reveal>Latest posts</h2>
        <NuxtLink
          to="/posts"
          class="home-journal__archive"
          data-motion-reveal
          data-cuelume-hover="tick"
          data-cuelume-toggle="page"
        >
          All posts <i class="i-hugeicons:arrow-right-01" aria-hidden="true" />
        </NuxtLink>
      </MotionRevealGroup>

      <ul v-if="posts.length" class="home-journal__list" role="list">
        <MotionRevealGroup
          v-for="post in posts"
          :key="post.path"
          as="li"
          class="home-journal__entry"
        >
          <NuxtLink
            :to="post.path"
            class="home-journal__post"
            data-motion-reveal
            data-cuelume-toggle="page"
          >
            <time :datetime="post.date">{{ dateFormat.format(new Date(post.date)) }}</time>
            <div class="home-journal__copy">
              <h3 :lang="post.lang">{{ post.title }}</h3>
              <p v-if="post.description" :lang="post.lang">{{ post.description }}</p>
            </div>
            <i class="home-journal__arrow i-hugeicons:arrow-up-right-01" aria-hidden="true" />
          </NuxtLink>
        </MotionRevealGroup>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.home-journal {
  --journal-feature-background: #303a4b;
  --journal-feature-hover: #3a4659;
  --journal-feature-ink: #f0eeea;

  width: var(--home-reading);
  margin: clamp(3rem, 5.5vw, 5rem) auto clamp(4rem, 10vw, 9rem);
}

:global(.dark) .home-journal {
  --journal-feature-background: #2b3443;
  --journal-feature-hover: #354052;
}

.home-journal__header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  column-gap: 1rem;
  margin-bottom: clamp(1rem, 2.8vw, 1.75rem);
}

.home-journal__header h2 {
  margin: 0;
  scroll-margin-top: 2rem;
  font-size: clamp(2rem, 4.8vw, 3.25rem);
  font-weight: 650;
  line-height: 1;
  letter-spacing: -0.055em;
}

.home-journal__archive {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
  font-weight: 650;
}

.home-journal__archive,
.home-journal__post {
  color: inherit;
  text-decoration: none;
}

.home-journal a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}

.home-journal__list {
  display: grid;
  gap: 1.25rem clamp(1.5rem, 3vw, 2.25rem);
  padding: 0;
  margin: 0;
  list-style: none;
}

.home-journal__post {
  display: grid;
  height: 100%;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'date arrow'
    'copy copy';
  align-content: center;
  align-items: center;
  gap: 0.375rem 0.75rem;
  padding-block: 0.625rem;
  overflow-wrap: anywhere;
}

.home-journal__post time {
  grid-area: date;
  color: color-mix(in srgb, currentColor 74%, transparent);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

.home-journal__copy {
  display: grid;
  grid-area: copy;
  gap: 0.375rem;
}

.home-journal__post h3 {
  margin: 0;
  font-size: clamp(1.25rem, 2.6vw, 1.5rem);
  font-weight: 650;
  line-height: 1.16;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.home-journal__post p {
  margin: 0;
  color: color-mix(in srgb, currentColor 84%, transparent);
  font-size: 1rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.home-journal__arrow {
  grid-area: arrow;
  color: color-mix(in srgb, currentColor 74%, transparent);
  font-size: 1.25rem;
  transition: transform 180ms ease;
}

.home-journal__entry:first-child .home-journal__post {
  min-height: 14rem;
  align-content: space-between;
  row-gap: 2rem;
  padding: clamp(1.25rem, 3.2vw, 2rem);
  border-radius: 0.5rem;
  background-color: var(--journal-feature-background);
  color: var(--journal-feature-ink);
  transition: background-color 180ms ease;
}

.home-journal__entry:first-child .home-journal__copy {
  gap: 0.75rem;
}

.home-journal__entry:first-child h3 {
  font-size: clamp(2rem, 4.5vw, 2.75rem);
  line-height: 1.04;
  letter-spacing: -0.05em;
}

.home-journal__entry:first-child .home-journal__arrow {
  color: inherit;
  font-size: 1.625rem;
}

.home-journal__entry:first-child .home-journal__post:focus-visible {
  outline-offset: -5px;
}

@media (hover: hover) and (pointer: fine) {
  .home-journal__archive:hover,
  .home-journal__entry:not(:first-child) .home-journal__post:hover h3 {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }

  .home-journal__entry:first-child .home-journal__post:hover {
    background-color: var(--journal-feature-hover);
  }

  .home-journal__post:hover .home-journal__arrow {
    transform: translate(2px, -2px);
  }
}

@media (min-width: 42rem) {
  .home-journal__list:has(> :nth-child(2)) {
    grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
  }

  .home-journal__list:has(> :nth-child(3)) > :first-child {
    grid-row: span 2;
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-journal__post .home-journal__arrow,
  .home-journal__entry:first-child .home-journal__post {
    transition: none;
  }

  .home-journal__post:hover .home-journal__arrow {
    transform: none;
  }
}
</style>
