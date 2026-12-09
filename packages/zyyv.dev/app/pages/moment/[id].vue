<script setup lang="ts">
import type { Moment } from '#shared/types/moment'
import MomentCard from '~/components/moment/MomentCard.vue'
import '~/styles/prose.css'

definePageMeta({
  key: (route) => route.path,
  middleware: async (to, from) => {
    if (import.meta.server) return
    const active = useState('moment-transition', () => '')
    const selected = useState<Moment | null>('selected-moment', () => null)
    const id = selected.value?.id
    const supported =
      typeof document.startViewTransition === 'function' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    to.meta.viewTransition = false
    if (!supported || from.path !== '/moment' || !id || to.path !== `/moment/${id}`) {
      active.value = ''
      return
    }
    active.value = id
    to.meta.viewTransition = true
    useNuxtApp().hooks.hookOnce('page:view-transition:start', (transition) => {
      void transition.finished
        .catch(() => {})
        .finally(() => {
          if (active.value === id) active.value = ''
        })
    })
    await nextTick()
  },
})

useMomentClock()
const route = useRoute()
const router = useRouter()
const id = String(route.params.id)
const path = `/moment/${encodeURIComponent(id)}`
const selected = useState<Moment | null>('selected-moment', () => null)
const initial = import.meta.client && selected.value?.id === id ? selected.value : null
const { data, error, status } = await useLazyFetch<Moment>(
  `/api/moments/${encodeURIComponent(id)}`,
  { deep: false },
)
const moment = computed(() => data.value ?? initial)
if (import.meta.server && error.value) throw createError(error.value)
if (import.meta.server && !moment.value)
  throw createError({ statusCode: 404, message: 'Moment not found' })
watch(error, (failure) => {
  if (failure && (!moment.value || failure.statusCode === 404)) showError(failure)
})

function returnToTimeline(event: MouseEvent) {
  const previous = router.options.history.state.back
  if (typeof previous !== 'string' || router.resolve(previous).path !== '/moment') return
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  event.preventDefault()
  router.back()
}

useSeoMeta({
  title: 'Moment by Chris',
  description: () =>
    Array.from(moment.value?.body || 'A moment shared by Chris.')
      .slice(0, 160)
      .join(''),
})
useHead({ link: [{ rel: 'canonical', href: `https://zyyv.dev${path}` }] })
</script>

<template>
  <div class="moment-page interior-shell max-w-152 pt-16 sm:pt-24">
    <header class="moment-detail__header">
      <NuxtLink
        to="/moment"
        data-cuelume-toggle="droplet"
        data-cuelume-hover="tick"
        @click.capture="returnToTimeline"
      >
        <i class="i-hugeicons:arrow-left-02" aria-hidden="true" /> All moments
      </NuxtLink>
      <h1 class="sr-only">Moment</h1>
    </header>
    <template v-if="moment">
      <MomentCard :moment="moment" detail />
      <div id="comments" class="scroll-mt-24">
        <Suspense>
          <LazyPostsPostComments :key="path" :path="path" language="en" hide-header />
        </Suspense>
      </div>
    </template>
    <p v-else-if="status === 'idle' || status === 'pending'" class="text-sm" role="status">
      Loading moment…
    </p>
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

@media (hover: hover) and (pointer: fine) {
  .moment-detail__header a:hover {
    color: var(--post-heading);
  }
}
</style>
