<script setup lang="ts">
import type { Repo } from '~/types'

const props = defineProps<{
  repo: Repo
  group: string
  featured: boolean
  previewEnabled: boolean
}>()

const previewUrl = computed(() => {
  const homepage = props.repo.homepage?.trim()
  return homepage && /^https?:\/\//i.test(homepage) ? homepage : null
})

const previewHost = computed(() => {
  try {
    return previewUrl.value ? new URL(previewUrl.value).hostname : ''
  } catch {
    return ''
  }
})

const accent = computed(() => ({
  '--repo-accent': props.repo.language ? getLanguageColor(props.repo.language) : '#718975',
}))
const previewLoaded = shallowRef(false)
watch(
  () => props.previewEnabled,
  () => {
    previewLoaded.value = false
  },
)
const primaryLabel = computed(
  () => `Open ${props.repo.name}${previewUrl.value ? ' website' : ' on GitHub'}`,
)
</script>

<template>
  <article class="project-card" :class="{ 'is-featured': featured }" :style="accent">
    <div class="project-card__heading">
      <span class="project-card__category">
        <StatusDot :color="accent['--repo-accent']" />
        {{ group }}
      </span>
      <i i-hugeicons:arrow-up-right-01 aria-hidden="true" />
    </div>

    <h2>
      <a
        class="project-card__link"
        :href="previewUrl || repo.html_url"
        target="_blank"
        rel="noreferrer"
        :aria-label="primaryLabel"
        data-cuelume-toggle="scan"
      >
        {{ repo.name }}
      </a>
    </h2>
    <p>{{ repo.description || 'Source code and project notes on GitHub.' }}</p>

    <div v-if="previewUrl" class="project-card__preview" aria-hidden="true" inert>
      <iframe
        v-if="previewEnabled"
        :src="previewUrl"
        :title="`${repo.name} website preview`"
        :class="{ 'is-loaded': previewLoaded }"
        tabindex="-1"
        referrerpolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-forms"
        @load="previewLoaded = true"
      />
      <span v-if="previewHost">{{ previewHost }}</span>
    </div>

    <div class="project-card__meta">
      <span v-if="repo.language">{{ repo.language }}</span>
      <span v-if="repo.stargazers_count" title="GitHub stars">
        <i i-hugeicons:star aria-hidden="true" />
        {{ repo.stargazers_count }}<span class="sr-only"> GitHub stars</span>
      </span>
      <span v-if="repo.forks_count" title="GitHub forks">
        <i i-hugeicons:git-fork aria-hidden="true" />
        {{ repo.forks_count }}<span class="sr-only"> GitHub forks</span>
      </span>
      <a
        v-if="previewUrl"
        class="project-card__source"
        :href="repo.html_url"
        target="_blank"
        rel="noreferrer"
        :aria-label="`View ${repo.name} source on GitHub`"
        title="Source on GitHub"
        data-cuelume-toggle="scan"
      >
        <i i-custom:github aria-hidden="true" />
      </a>
    </div>
  </article>
</template>

<style scoped>
.project-card {
  --card-radius: 0.65rem;
  --card-background: var(--canvas-card);
  position: relative;
  padding: 0.82rem 0.85rem 0.63rem;
  border-radius: var(--card-radius);
  background-color: var(--card-background);
  box-shadow: 0 2px 6px rgb(22 18 12 / 12%);
}

.project-card.is-featured {
  --card-background: color-mix(in srgb, var(--repo-accent) 15%, var(--canvas-card));
  padding: 0.95rem 1rem 0.77rem;
}

.project-card__heading {
  display: flex;
  min-height: 1.15rem;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.45rem;
  color: color-mix(in srgb, currentColor 77%, transparent);
  font-size: 0.73rem;
  line-height: 1.3;
}

.project-card__heading > i {
  width: 0.92rem;
  height: 0.92rem;
  flex: none;
}

.project-card__category {
  display: inline-flex;
  align-items: baseline;
  gap: 0.33rem;
}

.project-card h2 {
  margin: 0.42rem 0 0;
  font-size: 1.13rem;
  font-weight: 650;
  line-height: 1.05;
  letter-spacing: -0.045em;
  overflow-wrap: anywhere;
}

.is-featured h2 {
  font-size: 1.55rem;
  font-weight: 600;
}

.project-card__link {
  color: inherit;
  text-decoration: none;
}

.project-card__link::after {
  position: absolute;
  z-index: 1;
  inset: 0;
  border-radius: var(--card-radius);
  content: '';
}

.project-card p {
  margin: 0.46rem 0 0.6rem;
  color: color-mix(in srgb, currentColor 82%, transparent);
  font-size: 0.82rem;
  line-height: 1.38;
  overflow-wrap: anywhere;
}

.project-card__preview {
  --preview-scale: 0.29;
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: clip;
  margin-bottom: 0.6rem;
  border-radius: 0.45rem;
  background-color: color-mix(in srgb, var(--repo-accent) 11%, var(--card-background));
  pointer-events: none;
}

.project-card__preview iframe {
  position: absolute;
  inset: 0 auto auto 0;
  width: calc(100% / var(--preview-scale));
  height: calc(100% / var(--preview-scale));
  border: 0;
  opacity: 0;
  transform: scale(var(--preview-scale));
  transform-origin: top left;
}

.project-card__preview iframe.is-loaded {
  opacity: 1;
}

:global(.dark .project-card__preview iframe.is-loaded) {
  filter: brightness(0.88);
}

.project-card__preview > span {
  position: absolute;
  inset: auto auto 0.32rem 0.36rem;
  padding: 0.13rem 0.33rem;
  border-radius: 0.22rem;
  background-color: var(--card-background);
  font-size: 0.68rem;
  line-height: 1.15;
}

.project-card__meta {
  display: flex;
  min-height: 1.4rem;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.48rem;
  color: color-mix(in srgb, currentColor 76%, transparent);
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
}

.project-card__meta > span,
.project-card__source {
  display: inline-flex;
  align-items: center;
  gap: 0.19rem;
  white-space: nowrap;
}

.project-card__meta i {
  width: 0.75rem;
  height: 0.75rem;
  flex: none;
}

.project-card__source {
  position: relative;
  z-index: 2;
  justify-content: center;
  width: 1.35rem;
  height: 1.35rem;
  margin-inline-start: auto;
  border-radius: 0.25rem;
  color: inherit;
}

.project-card__source i {
  width: 0.95rem;
  height: 0.95rem;
}

@media (hover: hover) and (pointer: fine) {
  .project-card:has(.project-card__link:hover) {
    background-color: color-mix(in srgb, var(--repo-accent) 7%, var(--card-background));
  }

  .project-card__source:hover {
    background-color: color-mix(in srgb, currentColor 12%, transparent);
    color: var(--canvas-ink);
  }
}
</style>
