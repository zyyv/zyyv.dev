<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const statusCode = computed(() => props.error?.status ?? 500)
const isNotFound = computed(() => statusCode.value === 404)
const heading = computed(() => (isNotFound.value ? 'Out of frame.' : 'Something went dark.'))
const copy = computed(() =>
  isNotFound.value
    ? 'The photo or page you are looking for does not exist, or is private.'
    : 'The darkroom hit an unexpected error. Try going back to the gallery.',
)

useSeoMeta({
  title: () => `${statusCode.value} - Chris`,
  description: () => copy.value,
  robots: 'noindex, nofollow',
  ogTitle: () => `${statusCode.value} - Chris`,
  ogDescription: () => copy.value,
})

function handleClear() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="error-page">
    <p class="error-page__code">{{ statusCode }}</p>
    <h1 class="error-page__title">{{ heading }}</h1>
    <p class="error-page__copy">{{ copy }}</p>
    <button type="button" class="error-page__action" data-cuelume-hover="tick" @click="handleClear">
      <span>Back to photos</span>
      <i class="i-hugeicons:arrow-left-01" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.error-page {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  min-height: calc(100dvh - var(--site-header-height));
  padding: 2rem 1rem;
  text-align: center;
}

.error-page__code {
  margin: 0;
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  opacity: 0.44;
}

.error-page__title {
  margin: 0;
  font-size: clamp(2.5rem, 8vw, 6rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.06em;
}

.error-page__copy {
  width: min(23rem, 80vw);
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.6;
  opacity: 0.52;
}

.error-page__action {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  margin-top: 1rem;
  padding: 0 1rem;
  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  border-radius: 0.65rem;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 0.8rem;
  transition:
    background-color 240ms ease,
    transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.error-page__action:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 0.2rem;
}

@media (hover: hover) and (pointer: fine) {
  .error-page__action:hover {
    background: color-mix(in srgb, currentColor 6%, transparent);
    transform: translateY(-0.1rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .error-page__action {
    transition: none;
  }
}
</style>
