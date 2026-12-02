<script lang="ts" setup>
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import projects from '~/data/projects.json'
import type { Repo } from '~/types'

const projectGroups = Object.entries<Repo[]>(projects).filter(([, repos]) => repos.length > 0)
</script>

<template>
  <section class="projects" aria-label="Project list">
    <template v-if="projectGroups.length">
      <section v-for="[group, repos] in projectGroups" :key="group" class="projects__group">
        <header class="projects__group-heading">
          <h2>{{ group }}</h2>
          <span>{{ String(repos.length).padStart(2, '0') }}</span>
        </header>
        <div class="projects__grid">
          <ProjectsRepoCard v-for="repo in repos" :key="repo.id" :repo="repo" />
        </div>
      </section>
    </template>

    <MotionRevealGroup v-else as="div" class="projects__empty">
      <i i-hugeicons:cloud-server aria-hidden="true" data-motion-reveal />
      <div>
        <h2 data-motion-reveal>No projects listed</h2>
        <p data-motion-reveal>Find my latest work on GitHub.</p>
        <a
          href="https://github.com/zyyv"
          target="_blank"
          rel="noreferrer"
          data-motion-reveal
          data-cuelume-hover="tick"
          data-cuelume-toggle="scan"
          >Open GitHub</a
        >
      </div>
    </MotionRevealGroup>
  </section>
</template>

<style scoped>
.projects {
  padding: clamp(2.8rem, 6vw, 5rem) 0 clamp(6rem, 12vw, 9rem);
}

.projects__group + .projects__group {
  margin-top: clamp(4.5rem, 9vw, 7.5rem);
}

.projects__group-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 1.15rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}

.projects__group-heading h2 {
  margin: 0;
  font-size: clamp(1rem, 1.8vw, 1.25rem);
  font-weight: 520;
  letter-spacing: -0.035em;
}

.projects__group-heading span {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.62rem;
  opacity: 0.4;
}

.projects__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: 0.85rem;
}

.projects__empty {
  display: flex;
  max-width: 34rem;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.35rem;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 0.8rem;
}

.projects__empty > i {
  width: 1.4rem;
  height: 1.4rem;
  flex: 0 0 auto;
  opacity: 0.42;
}

.projects__empty h2 {
  margin: 0 0 0.45rem;
  font-size: 0.9rem;
  font-weight: 550;
}

.projects__empty p {
  margin: 0 0 0.75rem;
  font-size: 0.78rem;
  line-height: 1.55;
  opacity: 0.56;
}

.projects__empty a {
  color: inherit;
  font-size: 0.72rem;
  text-underline-offset: 0.2rem;
}
</style>
