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

      <ul v-if="posts.length" class="home-journal__list">
        <MotionRevealGroup v-for="post in posts" :key="post.path" as="li">
          <NuxtLink
            :to="post.path"
            class="home-journal__post"
            data-motion-reveal
            data-cuelume-toggle="page"
          >
            <time :datetime="post.date">{{ dateFormat.format(new Date(post.date)) }}</time>
            <h3 :lang="post.lang">{{ post.title }}</h3>
            <p v-if="post.description" :lang="post.lang">{{ post.description }}</p>
          </NuxtLink>
        </MotionRevealGroup>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.home-journal {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
  align-items: start;
  gap: clamp(1.75rem, 5vw, 4.5rem);
  width: var(--home-reading);
  margin: clamp(3rem, 5.5vw, 5rem) auto clamp(4rem, 10vw, 9rem);
}

.home-journal__header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  column-gap: 1rem;
  margin-bottom: 1.75rem;
}

.home-journal__header h2 {
  margin: 0;
  scroll-margin-top: 2rem;
  font-size: clamp(2.4rem, 5.2vw, 3.75rem);
  font-weight: 650;
  line-height: 1;
  letter-spacing: -0.07em;
}

.home-journal__archive {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.875rem;
  font-weight: 650;
}

.home-journal a {
  color: inherit;
  text-decoration: none;
}

.home-journal a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}

.home-journal__list {
  display: grid;
  gap: 1.65rem;
  padding: 0;
  margin: 0;
  list-style: none;
}

.home-journal__post {
  display: grid;
  gap: 0.34rem;
  overflow-wrap: anywhere;
}

.home-journal__post time,
.home-journal__post p,
.home-journal__destination small {
  color: color-mix(in srgb, currentColor 72%, transparent);
}

.home-journal__post time {
  font-size: 0.875rem;
}

.home-journal__post h3 {
  margin: 0;
  font-size: clamp(1.2rem, 2.5vw, 1.4rem);
  font-weight: 650;
  line-height: 1.27;
}

.home-journal__post p {
  margin: 0;
  font-size: 1rem;
  line-height: 1.55;
}

.home-journal__elsewhere {
  display: grid;
  gap: 1.25rem;
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: color-mix(in srgb, currentColor 6%, transparent);
}

.home-journal__elsewhere h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.home-journal__destination {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 0.25rem 0.5rem;
  font-size: 1.25rem;
  font-weight: 650;
  line-height: 1.3;
}

.home-journal__destination small {
  grid-column: 1 / -1;
  font-size: 0.9375rem;
  font-weight: 400;
  line-height: 1.45;
}

@media (hover: hover) and (pointer: fine) {
  .home-journal__archive:hover,
  .home-journal__post:hover h3,
  .home-journal__destination:hover span {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

@media (max-width: 767.9px) {
  .home-journal {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.75rem;
  }

  .home-journal__header {
    margin-bottom: 1.25rem;
  }
}
</style>
