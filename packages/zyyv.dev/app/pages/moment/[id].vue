<script setup lang="ts">
import type { Moment } from '#shared/types/moment'
import MomentCard from '~/components/moment/MomentCard.vue'
import PostComments from '~/components/posts/PostComments.vue'
import '~/styles/prose.css'

const route = useRoute()
const id = computed(() => String(route.params.id))
const path = computed(() => `/moment/${encodeURIComponent(id.value)}`)
const { data: moment, error } = await useFetch<Moment>(
  () => `/api/moments/${encodeURIComponent(id.value)}`,
)
if (error.value)
  throw createError({ statusCode: error.value.statusCode, message: error.value.message })
if (!moment.value) throw createError({ statusCode: 404, message: 'Moment not found' })

useSeoMeta({
  title: 'Moment by Chris',
  description: () =>
    Array.from(moment.value?.body || 'A moment shared by Chris.')
      .slice(0, 160)
      .join(''),
})
useHead({ link: [{ rel: 'canonical', href: () => `https://zyyv.dev${path.value}` }] })
</script>

<template>
  <div v-if="moment" class="moment-page interior-shell max-w-152 pt-16 sm:pt-24">
    <header class="moment-detail__header">
      <NuxtLink to="/moment" data-cuelume-toggle="droplet" data-cuelume-hover="tick">
        <i class="i-hugeicons:arrow-left-02" aria-hidden="true" /> All moments
      </NuxtLink>
      <h1>Moment</h1>
    </header>
    <MomentCard :moment="moment" detail />
    <PostComments :key="path" :path="path" language="en" />
  </div>
</template>

<style scoped>
.moment-detail__header {
  margin-block-end: 1.4rem;
}

.moment-detail__header a {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2.75rem;
  color: var(--post-muted);
  font-size: 0.8125rem;
}

.moment-detail__header h1 {
  margin: 0.4rem 0 0;
  color: var(--post-heading);
  font-size: clamp(1.65rem, 5vw, 2.4rem);
  font-weight: 500;
  letter-spacing: -0.05em;
}

@media (hover: hover) and (pointer: fine) {
  .moment-detail__header a:hover {
    color: var(--post-heading);
  }
}
</style>
