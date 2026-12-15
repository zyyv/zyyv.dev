<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { computed, shallowRef } from 'vue'
import SiteLoadError from '../components/SiteLoadError.vue'
import SiteLoading from '../components/SiteLoading.vue'

const examples = {
  posts: { name: 'Posts', variant: 'posts', label: 'Loading posts…' },
  post: { name: 'Post detail', variant: 'post', label: 'Loading post…' },
  moments: { name: 'Moments', variant: 'moments', label: 'Loading moments…' },
  photos: { name: 'Photos', variant: 'photos', label: 'Loading photos…' },
  photoView: { name: 'Photo view', variant: 'photos', label: 'Loading photo view…' },
  inline: { name: 'Pagination', variant: 'inline', label: 'Loading more…' },
  mark: { name: 'Compact', variant: 'mark', label: 'Loading preview…' },
  bar: { name: 'Route progress', variant: 'bar', label: 'Loading page…' },
  custom: { name: 'Custom slot', variant: 'inline', label: 'Sampling image colors…' },
} as const

const errors = {
  moments: 'Couldn’t load moments',
  photos: 'Couldn’t load photos',
  photoView: 'Couldn’t load this photo view',
  inline: 'Couldn’t load older moments',
} as const

function hasErrorPreview(key: string): key is keyof typeof errors {
  return Object.hasOwn(errors, key)
}

const initial = useRoute().query.error
const preview = typeof initial === 'string' && hasErrorPreview(initial) ? initial : undefined
const samples = preview
  ? {
      moments: examples.moments,
      photos: examples.photos,
      photoView: examples.photoView,
      inline: examples.inline,
    }
  : examples
const selection = shallowRef<keyof typeof examples>(preview ?? 'posts')
const message = computed(() =>
  hasErrorPreview(selection.value) ? errors[selection.value] : undefined,
)
const duration = shallowRef(3)
const active = shallowRef(!preview)
const failed = shallowRef(Boolean(preview))
const playback = shallowRef(0)
const example = computed(() => examples[selection.value])
const delay = computed(() => duration.value * 1000)
const { start, stop } = useTimeoutFn(() => (active.value = false), delay, { immediate: false })

function select(key: keyof typeof examples) {
  selection.value = key
  if (preview) finish(true)
  else hold()
}

function hold() {
  stop()
  failed.value = false
  active.value = true
}

function replay() {
  hold()
  playback.value++
  start()
}

function finish(error = false) {
  stop()
  failed.value = error
  active.value = false
}
</script>

<template>
  <section id="loading" class="loading-debug" aria-labelledby="loading-debug-title">
    <header class="loading-debug__header">
      <h2 id="loading-debug-title">{{ preview ? 'Load errors' : 'Loading' }}</h2>
      <p v-if="preview">Select a failed request. Try again simulates a successful retry.</p>
      <p v-else>Switch examples and use the site theme toggle to check both color modes.</p>
    </header>

    <div class="loading-debug__panel">
      <div class="loading-debug__examples" role="group" aria-label="Loading examples">
        <button
          v-for="(sample, key) in samples"
          :key="key"
          type="button"
          :aria-pressed="selection === key"
          :class="{ 'is-active': selection === key }"
          @click="select(key)"
        >
          {{ sample.name }}
        </button>
      </div>

      <div class="loading-debug__toolbar">
        <label class="loading-debug__duration">
          <span>Duration</span>
          <input v-model.number="duration" type="range" min="0.5" max="5" step="0.5" />
          <output>{{ duration.toFixed(1) }}s</output>
        </label>
        <div class="loading-debug__actions">
          <button
            type="button"
            class="loading-debug__action loading-debug__action--primary"
            @click="replay"
          >
            Replay
          </button>
          <button type="button" class="loading-debug__action" @click="hold">Hold</button>
          <button type="button" class="loading-debug__action" @click="finish()">Finish</button>
          <button
            type="button"
            class="loading-debug__action loading-debug__action--danger"
            @click="finish(true)"
          >
            Error
          </button>
        </div>
      </div>
    </div>

    <div
      class="loading-debug__stage"
      :class="{ 'loading-debug__stage--magnified': selection === 'mark' || selection === 'inline' }"
      :data-variant="example.variant"
    >
      <SiteLoading
        :key="playback"
        :active="active"
        :variant="example.variant"
        :label="example.label"
        :class="{ 'loading-debug__route-bar': selection === 'bar' }"
        :progress="selection === 'bar' ? 65 : undefined"
      >
        <template v-if="selection === 'custom'" #loading>
          <div class="loading-debug__swatches">
            <span v-for="index in 5" :key="index" />
          </div>
        </template>
        <SiteLoadError
          v-if="failed && message"
          class="min-h-full"
          :message="message"
          :compact="selection === 'inline'"
          @retry="replay"
        />
        <span
          v-else
          class="loading-debug__result"
          :class="{ 'loading-debug__result--error': failed }"
          :role="failed ? 'alert' : undefined"
        >
          {{ failed ? 'This preview failed to load.' : `${example.name} ready.` }}
        </span>
      </SiteLoading>
    </div>
  </section>
</template>

<style scoped>
.loading-debug {
  min-width: 0;
  scroll-margin-block-start: var(--site-header-height);
}

.loading-debug__header h2 {
  margin: 0;
  font-size: 1.75rem;
  font-weight: 500;
  letter-spacing: -0.035em;
}

.loading-debug__header p {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
  opacity: 0.65;
}

.loading-debug__panel {
  display: grid;
  gap: 1.1rem;
  margin-block-start: 1.5rem;
  padding: 1.1rem;
  border: 1px solid color-mix(in srgb, var(--site-loading-ink) 22%, transparent);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--site-background-horizon) 38%, transparent);
}

.loading-debug__examples {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.loading-debug__examples button {
  padding: 0.42rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--site-loading-ink) 26%, transparent);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  letter-spacing: 0.01em;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    color 140ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .loading-debug__examples button:hover:not(.is-active) {
    border-color: color-mix(in srgb, var(--site-loading-ink) 48%, transparent);
    background: color-mix(in srgb, var(--site-loading-ink) 8%, transparent);
  }
}

.loading-debug__examples button.is-active {
  border-color: var(--site-loading-ink);
  background: var(--site-loading-ink);
  color: var(--site-background-base);
}

.loading-debug__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.9rem 1.5rem;
  padding-block-start: 1rem;
  border-block-start: 1px solid color-mix(in srgb, var(--site-loading-ink) 14%, transparent);
}

.loading-debug__duration {
  display: flex;
  flex: 1 1 14rem;
  align-items: center;
  gap: 0.7rem;
  font-size: 0.82rem;
  font-weight: 500;
  user-select: none;
}

.loading-debug__duration output {
  min-width: 2.6rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
}

.loading-debug__duration input {
  flex: 1;
  height: 1.1rem;
  margin: 0;
  appearance: none;
  background: transparent;
  cursor: pointer;
}

.loading-debug__duration input::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--site-loading-ink) 28%, transparent);
}

.loading-debug__duration input::-webkit-slider-thumb {
  appearance: none;
  width: 0.95rem;
  height: 0.95rem;
  margin-block-start: -0.4rem;
  border: none;
  border-radius: 50%;
  background: var(--site-loading-accent);
  box-shadow: 0 1px 4px rgb(0 0 0 / 25%);
  transition: scale 140ms ease;
}

.loading-debug__duration input::-moz-range-track {
  height: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--site-loading-ink) 28%, transparent);
}

.loading-debug__duration input::-moz-range-thumb {
  width: 0.95rem;
  height: 0.95rem;
  border: none;
  border-radius: 50%;
  background: var(--site-loading-accent);
  box-shadow: 0 1px 4px rgb(0 0 0 / 25%);
}

@media (hover: hover) and (pointer: fine) {
  .loading-debug__duration input:hover::-webkit-slider-thumb {
    scale: 1.2;
  }
}

.loading-debug__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.loading-debug__action {
  padding: 0.48rem 1rem;
  border: 1px solid color-mix(in srgb, var(--site-loading-ink) 30%, transparent);
  border-radius: 0.6rem;
  background: color-mix(in srgb, var(--site-background-base) 55%, transparent);
  color: inherit;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    translate 140ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .loading-debug__action:hover {
    border-color: color-mix(in srgb, var(--site-loading-ink) 55%, transparent);
    background: color-mix(in srgb, var(--site-loading-ink) 10%, transparent);
  }
}

.loading-debug__action:active {
  translate: 0 1px;
}

.loading-debug__action--primary {
  border-color: var(--site-loading-ink);
  background: var(--site-loading-ink);
  color: var(--site-background-base);
}

@media (hover: hover) and (pointer: fine) {
  .loading-debug__action--primary:hover {
    border-color: var(--site-loading-ink);
    background: color-mix(in srgb, var(--site-loading-ink) 86%, var(--site-background-base));
  }
}

.loading-debug__action--danger {
  border-color: color-mix(in srgb, var(--site-loading-accent) 55%, transparent);
  color: var(--site-loading-accent);
}

@media (hover: hover) and (pointer: fine) {
  .loading-debug__action--danger:hover {
    border-color: var(--site-loading-accent);
    background: color-mix(in srgb, var(--site-loading-accent) 12%, transparent);
  }
}

.loading-debug__stage {
  display: grid;
  min-height: 28rem;
  margin-block-start: 1.4rem;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  border: 1px solid color-mix(in srgb, var(--site-loading-ink) 22%, transparent);
  border-radius: 1.25rem;
  background:
    radial-gradient(
      120% 90% at 50% 0%,
      color-mix(in srgb, var(--site-background-sky) 32%, transparent),
      transparent 62%
    ),
    color-mix(in srgb, var(--site-background-base) 62%, transparent);
  overflow: hidden;
}

.loading-debug__stage > .loading-debug__route-bar {
  position: relative;
  z-index: auto;
}

.loading-debug__stage--magnified {
  place-items: center;
}

.loading-debug__stage--magnified :deep(.site-loading__caption) {
  font-size: 1.6rem;
  gap: 1.1rem;
}

.loading-debug__stage--magnified :deep(.site-loading__glyph) {
  width: 7rem;
  height: 7rem;
}

.loading-debug__stage--magnified :deep(.site-loading--mark .site-loading__glyph) {
  width: 9rem;
  height: 9rem;
}

.loading-debug__stage--magnified :deep(.site-loading__dots) {
  gap: 0.5rem;
}

.loading-debug__stage--magnified :deep(.site-loading__dots span) {
  width: 0.55rem;
  height: 0.55rem;
}

.loading-debug__result {
  display: grid;
  min-height: 100%;
  place-items: center;
  font-size: 1.05rem;
  font-weight: 500;
  letter-spacing: 0.01em;
  text-align: center;
}

.loading-debug__result--error {
  color: var(--site-loading-accent);
}

.loading-debug__route-bar .loading-debug__result {
  min-height: 0;
  margin-block-start: 1rem;
}

.loading-debug__swatches {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.5rem;
}

.loading-debug__swatches span {
  height: 2.5rem;
  border: 1px solid color-mix(in srgb, var(--site-loading-ink) 14%, transparent);
  border-radius: 0.5rem;
  background: var(--site-loading-gradient);
  opacity: 0.3;
}
</style>
