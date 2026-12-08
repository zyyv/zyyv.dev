<script setup lang="ts">
import { NuxtLink } from '#components'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import type { UseItem } from '~/types/use'

defineProps<{ items: UseItem[] }>()
</script>

<template>
  <ul class="icon-collections" role="list">
    <MotionRevealGroup
      v-for="(item, index) in items"
      :key="item.id"
      as="li"
      :delay="Math.min(index, 3) * 0.13"
    >
      <component
        :is="item.href ? NuxtLink : 'div'"
        :to="item.href"
        :external="item.href ? !item.href.startsWith('/') : undefined"
        :data-cuelume-hover="item.href ? 'tick' : undefined"
        :data-cuelume-toggle="item.href ? (item.href.startsWith('/') ? 'page' : 'scan') : undefined"
        class="icon-collections__card"
        :class="{
          '@hover:[border-color:color-mix(in_srgb,currentColor_34%,transparent)]': item.href,
        }"
        data-motion-reveal
      >
        <div class="icon-collections__heading">
          <div>
            <h3>{{ item.name }}</h3>
            <p v-if="item.summary">{{ item.summary }}</p>
          </div>
          <i v-if="item.href" class="i-hugeicons:arrow-up-right-02" aria-hidden="true" />
        </div>
        <div v-if="item.iconPreview?.length" class="icon-collections__preview" aria-hidden="true">
          <span v-for="icon in item.iconPreview" :key="icon" :title="icon.slice(2)">
            <i :class="icon" />
          </span>
        </div>
      </component>
    </MotionRevealGroup>
  </ul>
</template>

<style scoped>
.icon-collections {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.75rem, 2vw, 1.35rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

.icon-collections__card {
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 1.3rem;
  height: 100%;
  padding: clamp(1.05rem, 2.2vw, 1.5rem);
  border: 1px solid var(--use-line);
  border-block-start-color: color-mix(in srgb, currentColor 28%, transparent);
  border-radius: 0.85rem;
  background-color: transparent;
  -webkit-backdrop-filter: blur(1.1rem);
  backdrop-filter: blur(1.1rem);
  color: inherit;
  text-decoration: none;
  transition: border-color 180ms ease;
}

.icon-collections__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.6rem;
}

.icon-collections__heading h3 {
  margin: 0;
  font-size: clamp(1.12rem, 2vw, 1.45rem);
  font-weight: 580;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.icon-collections__heading p {
  margin: 0.45rem 0 0;
  color: var(--use-muted);
  font-size: 0.8rem;
  line-height: 1.55;
}

.icon-collections__heading i {
  flex: none;
  margin-block-start: 0.12rem;
  color: var(--use-muted);
  font-size: 0.85rem;
}

.icon-collections__preview {
  align-self: end;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.icon-collections__preview span {
  display: grid;
  min-height: clamp(2.85rem, 5vw, 3.45rem);
  place-items: center;
}

.icon-collections__preview span:not(:nth-child(4n)) {
  border-inline-end: 1px dashed var(--use-line);
}

.icon-collections__preview span:nth-child(-n + 12) {
  border-block-end: 1px dashed var(--use-line);
}

.icon-collections__preview i {
  font-size: clamp(1.1rem, 2.2vw, 1.5rem);
}

@media (max-width: 46rem) {
  .icon-collections {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .icon-collections__card {
    transition: none;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .icon-collections__card {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
</style>
