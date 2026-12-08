<script setup lang="ts">
import { NuxtLink } from '#components'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import type { UseItem } from '~/types/use'
import {
  formatUseMoney,
  getUseItemFields,
  useRecordLabels,
  useStatusLabels,
} from '~/utils/useInventory'

const { item, delay } = defineProps<{ item: UseItem; delay?: number }>()

const kindIcons = {
  hardware: 'i-hugeicons:package',
  software: 'i-hugeicons:laptop',
  subscription: 'i-hugeicons:cloud',
  other: 'i-hugeicons:note',
} satisfies Record<UseItem['kind'], string>

const fields = computed(() => getUseItemFields(item))
const history = computed(() =>
  [...(item.history ?? [])].sort((a, b) => b.date.localeCompare(a.date)),
)
const startedOn = computed(() => history.value.find((record) => record.type === 'started')?.date)
const hasDetails = computed(() =>
  Boolean(
    !item.href &&
    (fields.value.length || item.note || item.image || item.links?.length || history.value.length),
  ),
)
</script>

<template>
  <MotionRevealGroup as="li" class="use-item" :delay="delay">
    <component :is="hasDetails ? 'details' : 'div'" class="use-item__disclosure" data-motion-reveal>
      <component
        :is="item.href ? NuxtLink : hasDetails ? 'summary' : 'div'"
        :to="item.href || undefined"
        class="use-item__summary"
        :data-cuelume-toggle="
          hasDetails
            ? 'toggle'
            : item.href
              ? item.href.startsWith('/')
                ? 'page'
                : 'scan'
              : undefined
        "
        :data-cuelume-hover="item.href ? 'tick' : undefined"
      >
        <i class="use-item__icon" :class="item.icon || kindIcons[item.kind]" aria-hidden="true" />
        <span class="use-item__copy">
          <strong>{{ item.name }}</strong>
          <span v-if="item.summary">{{ item.summary }}</span>
        </span>
        <span v-if="item.status || startedOn" class="use-item__meta">
          <span v-if="item.status" class="use-item__status">
            <span :class="{ 'use-item__active': item.status === 'active' }" aria-hidden="true" />
            {{ useStatusLabels[item.status] }}
          </span>
          <time v-if="startedOn" :datetime="startedOn">{{ startedOn }}</time>
        </span>
        <i
          v-if="hasDetails"
          class="use-item__chevron i-hugeicons:arrow-down-01"
          aria-hidden="true"
        />
        <i
          v-else-if="item.href"
          class="use-item__chevron i-hugeicons:arrow-up-right-02"
          aria-hidden="true"
        />
      </component>

      <div v-if="hasDetails" class="use-item__details">
        <p v-if="item.note" class="m-0">{{ item.note }}</p>

        <img
          v-if="item.image"
          :src="item.image.src"
          :alt="item.image.alt"
          :width="item.image.width"
          :height="item.image.height"
          class="h-auto max-w-full"
          loading="lazy"
          decoding="async"
        />

        <dl v-if="fields.length" class="use-item__specs">
          <template v-for="(field, index) in fields" :key="index">
            <dt>{{ field.label }}</dt>
            <dd>{{ field.value }}</dd>
          </template>
        </dl>

        <ul v-if="history.length" class="use-item__history" aria-label="条目记录">
          <li v-for="record in history" :key="record.id">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <time :datetime="record.date">{{ record.date }}</time>
              <span>{{ record.title || useRecordLabels[record.type] }}</span>
              <span v-if="record.cost">{{ formatUseMoney(record.cost) }}</span>
            </div>
            <p v-if="record.note" class="m-0 mt-1">{{ record.note }}</p>
          </li>
        </ul>

        <div v-if="item.links?.length" class="flex flex-wrap gap-x-5">
          <NuxtLink
            v-for="link in item.links"
            :key="link.href"
            :to="link.href"
            class="use-item__link inline-flex min-h-11 items-center gap-1.5"
            data-cuelume-hover="tick"
            :data-cuelume-toggle="link.href.startsWith('/') ? 'page' : 'scan'"
          >
            {{ link.label }}
            <i class="i-hugeicons:arrow-up-right-02" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>
    </component>
  </MotionRevealGroup>
</template>

<style scoped>
.use-item {
  --use-item-icon-column: 2rem;

  position: relative;
  min-width: 0;
  overflow-wrap: anywhere;
}

.use-item + .use-item {
  border-block-start: 1px solid var(--use-line);
}

.use-item__summary {
  display: grid;
  grid-template-columns: var(--use-item-icon-column) minmax(0, 1fr) max-content 0.9rem;
  gap: 0.3rem 0.8rem;
  align-items: center;
  min-height: 4.65rem;
  padding-block: 0.8rem;
  color: inherit;
  text-decoration: none;
}

summary.use-item__summary {
  cursor: pointer;
  list-style: none;
}

.use-item__summary::-webkit-details-marker {
  display: none;
}

.use-item__icon {
  justify-self: center;
  font-size: 1.5rem;
}

.use-item__chevron {
  grid-column: -2;
  justify-self: end;
}

.use-item__meta {
  display: grid;
  justify-items: end;
  gap: 0.3rem;
  color: var(--use-muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.use-item__copy {
  display: grid;
  gap: 0.25rem;
}

.use-item__copy strong {
  font-size: 1.15rem;
  font-weight: 630;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.use-item__copy > span,
.use-item__status,
.use-item__specs dt,
.use-item__history :is(time, p),
.use-item__chevron {
  color: var(--use-muted);
}

.use-item__copy > span {
  font-size: 0.85rem;
  line-height: 1.55;
  text-wrap: pretty;
}

.use-item__status {
  display: flex;
  align-items: center;
  gap: 0.33rem;
  font-size: 0.75rem;
  white-space: nowrap;
}

.use-item__status > span {
  width: 0.32rem;
  height: 0.32rem;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.55;
}

.use-item__status > .use-item__active {
  background: var(--use-accent);
  opacity: 1;
}

.use-item__chevron {
  font-size: 0.88rem;
  transition:
    color 180ms ease,
    rotate 180ms ease;
}

.use-item__disclosure[open] .use-item__chevron {
  color: var(--use-accent);
  rotate: 180deg;
}

.use-item__details {
  display: grid;
  gap: 0.95rem;
  margin-inline-start: calc(var(--use-item-icon-column) + 0.8rem);
  margin-block-end: 1rem;
  padding: 1rem 1rem 0.6rem;
  border-inline-start: 1px solid var(--use-line);
  background: color-mix(in srgb, currentColor 4%, transparent);
  font-size: 0.85rem;
  line-height: 1.55;
}

.use-item__specs {
  display: grid;
  grid-template-columns: minmax(4.5rem, max-content) minmax(0, 1fr);
  gap: 0.5rem 1.25rem;
  margin: 0;
}

.use-item__specs dd {
  margin: 0;
}

.use-item__history {
  display: grid;
  gap: 0.8rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.use-item__history time {
  font-variant-numeric: tabular-nums;
}

.use-item__link {
  color: var(--use-accent);
  text-decoration: none;
}

@media (hover: hover) and (pointer: fine) {
  :is(summary, a).use-item__summary:hover :is(strong, .use-item__chevron) {
    color: var(--use-accent);
  }

  .use-item__link:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

@media (max-width: 29rem) {
  .use-item__summary {
    grid-template-columns: var(--use-item-icon-column) minmax(0, 1fr) 0.9rem;
  }

  .use-item__meta {
    grid-area: 2 / 2;
    justify-items: start;
  }

  .use-item__chevron {
    grid-area: 1 / 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .use-item__chevron {
    transition: none;
  }
}
</style>
