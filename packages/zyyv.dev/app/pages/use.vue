<script setup lang="ts">
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import UseDevices from '~/components/use/UseDevices.vue'
import UseIconCollections from '~/components/use/UseIconCollections.vue'
import UseInventoryItem from '~/components/use/UseInventoryItem.vue'
import UsePalette from '~/components/use/UsePalette.vue'
import { useCategories } from '~/data/use/catalog'
import { prepareMotionRevealKey } from '~/utils/motionReveal'

const heading = 'Use'
const description = 'The tools I make with, and the little things I keep close.'
const title = `${heading} - Chris`
const url = 'https://zyyv.dev/use'
const ogImage = 'https://zyyv.dev/og.png#1'

useSeoMeta({
  title,
  description,
  ogType: 'website',
  ogTitle: title,
  ogDescription: description,
  ogImage,
  ogUrl: url,
  twitterTitle: title,
  twitterDescription: description,
  twitterImage: ogImage,
})
useHead({ link: [{ rel: 'canonical', href: url }] })
provide(prepareMotionRevealKey, true)

const categoryId = shallowRef(useCategories[0]?.id)
const activeCategory = computed(() =>
  useCategories.find((category) => category.id === categoryId.value),
)
const groups = computed(() =>
  (activeCategory.value?.groups ?? []).filter((group) => group.items.length),
)
</script>

<template>
  <div class="interior-shell use-page" lang="zh-CN">
    <PageHeader :title="heading" :description="description" lang="en" />

    <MotionRevealGroup class="use-controls" :delay="0.09">
      <div class="use-nav" role="group" aria-label="按分类浏览">
        <button
          v-for="category in useCategories"
          :key="category.id"
          type="button"
          class="use-control use-nav__button"
          :aria-pressed="categoryId === category.id"
          aria-controls="use-results"
          data-motion-reveal
          data-cuelume-hover="tick"
          data-cuelume-toggle="toggle"
          @click="categoryId = category.id"
        >
          {{ category.label }}
        </button>
      </div>
    </MotionRevealGroup>

    <MotionRevealGroup
      v-if="activeCategory"
      :key="activeCategory.id"
      as="section"
      id="use-results"
      class="use-results"
      :class="{
        'use-results--editorial': !activeCategory.layout || activeCategory.layout === 'palette',
      }"
      aria-labelledby="use-title"
    >
      <h2 id="use-title" class="sr-only">{{ activeCategory.label }}</h2>
      <p v-if="activeCategory.description" class="use-description" data-motion-reveal>
        {{ activeCategory.description }}
      </p>

      <UseDevices v-if="activeCategory.layout === 'devices' && groups.length" :groups="groups" />
      <UsePalette
        v-else-if="activeCategory.layout === 'palette' && activeCategory.swatches?.length"
        :swatches="activeCategory.swatches"
      />
      <UseIconCollections
        v-else-if="activeCategory.layout === 'icons' && groups.length"
        :items="groups.flatMap((group) => group.items)"
      />
      <div
        v-else-if="groups.length"
        class="use-groups"
        :class="{ 'use-groups--paired': groups.length === 2 }"
      >
        <div v-for="group in groups" :key="group.id">
          <h3 v-if="groups.length > 1" class="use-group__title" data-motion-reveal>
            {{ group.label }}
          </h3>
          <ul class="use-list">
            <UseInventoryItem
              v-for="(item, index) in group.items"
              :key="item.id"
              :item="item"
              :delay="Math.min(index, 5) * 0.07"
            />
          </ul>
        </div>
      </div>
      <p v-else class="use-description" data-motion-reveal>这里还没有条目。</p>
    </MotionRevealGroup>
  </div>
</template>

<style scoped>
.use-page {
  --use-accent: #893849;
  --use-muted: color-mix(in srgb, currentColor 74%, transparent);
  --use-line: color-mix(in srgb, currentColor 18%, transparent);

  padding-block-end: clamp(4rem, 11vw, 8rem);
}

.use-page:where(.dark *) {
  --use-accent: #f3a5b4;
}

.use-controls {
  padding-block-end: 0.55rem;
  border-block-end: 1px solid var(--use-line);
}

.use-nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: clamp(0.65rem, 2.7vw, 1.7rem);
}

.use-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--use-muted);
  font: inherit;
  font-size: 0.875rem;
  white-space: nowrap;
  cursor: pointer;
  transition: color 180ms ease;
}

.use-control[aria-pressed='true'] {
  color: var(--use-accent);
}

.use-nav__button {
  position: relative;
  min-width: 2.75rem;
  padding-inline: 0.3rem;
}

.use-nav__button[aria-pressed='true']::after {
  position: absolute;
  inset: auto 0 0.2rem;
  width: 0.8rem;
  height: 2px;
  margin-inline: auto;
  border-radius: 1px;
  background: currentColor;
  content: '';
}

.use-results {
  min-height: 14rem;
  margin-block-start: clamp(1.6rem, 4vw, 2.75rem);
}

.use-results--editorial {
  max-width: 58rem;
}

.use-groups {
  display: grid;
  gap: clamp(2rem, 5vw, 3rem);
}

.use-group__title {
  margin: 0 0 1.1rem;
  font-size: clamp(1.35rem, 3vw, 1.9rem);
  font-weight: 580;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.use-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.use-description {
  margin: 0 0 1.2rem;
  color: var(--use-muted);
  font-size: 0.9rem;
}

@media (min-width: 46.01rem) {
  .use-groups--paired {
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.72fr);
    gap: clamp(2rem, 6vw, 5rem);
  }
}

@media (hover: hover) and (pointer: fine) {
  .use-control:hover {
    color: var(--use-accent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .use-control {
    transition: none;
  }
}
</style>
