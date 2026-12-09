<script setup lang="ts">
import { play } from 'cuelume'
import type { Moment, MomentDiscussionPreview, MomentFeed } from '#shared/types/moment'
import MomentCard from '~/components/moment/MomentCard.vue'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import '~/styles/prose.css'

useSeoMeta({ title: 'Moment - Chris', description: 'Short notes, photos, and videos by Chris.' })
useHead({ link: [{ rel: 'canonical', href: 'https://zyyv.dev/moment' }] })

useMomentClock()

const firstPage = useState<MomentFeed | null>('moment-first-page', () => shallowRef(null))
const olderPages = useState<MomentFeed[]>('moment-older-pages', () => shallowRef([]))
const discussions = useState<Record<string, MomentDiscussionPreview | null>>(
  'moment-discussion-previews',
  () => shallowRef({}),
)
const loadingOlder = useState('moment-loading-older', () => false)
const olderError = useState('moment-older-error', () => false)
const { data, status, refresh } = await useLazyFetch<MomentFeed>('/api/moments', {
  key: 'moment-feed',
  deep: false,
  getCachedData(key, app, { cause }) {
    if (cause === 'initial') return firstPage.value ?? app.payload.data[key]
  },
})
watch(
  data,
  (page) => {
    if (page) firstPage.value = page
  },
  { immediate: true },
)

const cursor = computed(() => (olderPages.value.at(-1) ?? firstPage.value)?.nextCursor)
const moments = computed(() =>
  (firstPage.value?.moments ?? []).concat(olderPages.value.flatMap((page) => page.moments)),
)
const mounted = shallowRef(false)
const sentinel = useTemplateRef<HTMLElement>('sentinel')
const nearEnd = shallowRef(false)
const loadDistance = 360
const { isSupported: observerSupported } = useIntersectionObserver(
  sentinel,
  ([entry]) => (nearEnd.value = Boolean(entry?.isIntersecting)),
  { rootMargin: `0px 0px ${loadDistance}px 0px` },
)

async function loadReplyPreviews(items: Moment[]) {
  const ids = items.map(({ id }) => id).filter((id) => !Object.hasOwn(discussions.value, id))
  if (!ids.length) return
  const previews = await $fetch<Record<string, MomentDiscussionPreview>>('/api/moments/replies', {
    query: { ids: ids.join(',') },
  }).catch(() => null)
  if (!previews) return
  discussions.value = {
    ...discussions.value,
    ...Object.fromEntries(ids.map((id) => [id, discussions.value[id] ?? previews[id] ?? null])),
  }
}

onMounted(() => (mounted.value = true))
onBeforeUnmount(() => (mounted.value = false))
watch([() => firstPage.value?.moments, mounted], ([items, ready]) => {
  if (ready && items) void loadReplyPreviews(items)
})

async function retry() {
  await refresh()
  play(status.value === 'success' ? 'success' : 'error')
}

async function loadOlder(requested = false) {
  const before = cursor.value
  if (!before || loadingOlder.value) return
  loadingOlder.value = true
  olderError.value = false
  try {
    const page = await $fetch<MomentFeed>('/api/moments', { query: { before } })
    const seen = new Set(moments.value.map(({ id }) => id))
    const items = page.moments.filter(({ id }) => !seen.has(id))
    const nextCursor = page.nextCursor === before ? null : page.nextCursor
    olderPages.value = [...olderPages.value, { moments: items, nextCursor }]
    void loadReplyPreviews(items)
    if (requested && mounted.value) play('success')
  } catch {
    olderError.value = true
    if (requested && mounted.value) play('error')
  } finally {
    loadingOlder.value = false
  }
}

watch(
  [mounted, nearEnd, cursor, loadingOlder],
  ([ready, visible, before, loading]) => {
    if (!ready || !visible || !before || loading || olderError.value) return
    const bounds = sentinel.value?.getBoundingClientRect()
    if (bounds && bounds.bottom >= 0 && bounds.top <= window.innerHeight + loadDistance) {
      void loadOlder()
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="moment-page interior-shell max-w-152 pt-18 sm:pt-28 pb-32">
    <MotionRevealGroup as="header" class="moment-heading">
      <h1 data-motion-reveal>Moment</h1>
      <p data-motion-reveal>Passing days, in words and frames.</p>
    </MotionRevealGroup>
    <p
      v-if="!moments.length && (status === 'idle' || status === 'pending')"
      class="text-sm"
      role="status"
    >
      Loading moments…
    </p>
    <div v-else-if="!moments.length && status === 'error'" class="text-sm">
      <p role="alert">Moments are temporarily unavailable.</p>
      <button type="button" class="moment-action" data-cuelume-toggle="pulse" @click="retry">
        Try again
      </button>
    </div>
    <p v-else-if="!moments.length" class="text-sm">No moments yet.</p>
    <div v-else aria-label="Moment timeline">
      <MomentCard
        v-for="moment in moments"
        :key="moment.id"
        :moment="moment"
        :reply="discussions[moment.id]?.firstReply"
        :comment-count="discussions[moment.id]?.commentCount"
      />
      <p v-if="loadingOlder" class="text-sm" role="status">Loading older moments…</p>
      <div v-else-if="olderError" class="text-sm">
        <p role="alert">Couldn’t load older moments.</p>
        <button
          type="button"
          class="moment-action"
          data-cuelume-toggle="pulse"
          @click="loadOlder(true)"
        >
          Try again
        </button>
      </div>
      <button
        v-else-if="mounted && !observerSupported && cursor"
        type="button"
        class="moment-action"
        data-cuelume-toggle="pulse"
        @click="loadOlder(true)"
      >
        Load older moments
      </button>
      <div v-if="cursor" ref="sentinel" class="h-px" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
.moment-heading {
  margin-block-end: clamp(1.5rem, 5vw, 2.5rem);
}

.moment-heading h1 {
  margin: 0;
  color: var(--post-heading);
  font-family: 'DM Sans', sans-serif;
  font-size: clamp(2.6rem, 8vw, 4.5rem);
  font-weight: 500;
  line-height: 0.95;
  letter-spacing: -0.065em;
}

.moment-heading p {
  margin: 0.75rem 0 0;
  color: var(--post-muted);
  font-size: 0.9rem;
}

.moment-action {
  min-height: 2.75rem;
  margin-block-start: 0.4rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--post-heading);
  font: inherit;
  font-size: 0.875rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
</style>
