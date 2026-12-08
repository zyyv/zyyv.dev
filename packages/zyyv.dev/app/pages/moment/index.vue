<script setup lang="ts">
import { play } from 'cuelume'
import type { Moment, MomentFeed } from '#shared/types/moment'
import MomentCard from '~/components/moment/MomentCard.vue'
import '~/styles/prose.css'

useSeoMeta({ title: 'Moment - Chris', description: 'Short notes, photos, and videos by Chris.' })
useHead({ link: [{ rel: 'canonical', href: 'https://zyyv.dev/moment' }] })

const { data, status, refresh } = await useFetch<MomentFeed>('/api/moments')
const older = shallowRef<Moment[]>([])
const olderCursor = shallowRef<string | null | undefined>()
const loadingOlder = shallowRef(false)
const olderError = shallowRef(false)
const cursor = computed(() =>
  olderCursor.value === undefined ? data.value?.nextCursor : olderCursor.value,
)
const moments = computed(() => [...(data.value?.moments ?? []), ...older.value])

async function retry() {
  await refresh()
  play(status.value === 'success' ? 'success' : 'error')
}

async function loadOlder() {
  const before = cursor.value
  if (!before || loadingOlder.value) return
  loadingOlder.value = true
  olderError.value = false
  try {
    const page = await $fetch<MomentFeed>('/api/moments', { query: { before } })
    older.value = [...older.value, ...page.moments]
    olderCursor.value = page.nextCursor
    play('success')
  } catch {
    olderError.value = true
    play('error')
  } finally {
    loadingOlder.value = false
  }
}
</script>

<template>
  <div class="moment-page interior-shell max-w-152 pt-18 sm:pt-28 pb-32">
    <header class="moment-heading">
      <h1>Moment</h1>
      <p>Short notes, photos, and videos by Chris.</p>
    </header>
    <p v-if="status === 'pending'" class="text-sm" role="status">Loading moments…</p>
    <div v-else-if="status === 'error'" class="text-sm">
      <p role="alert">Moments are temporarily unavailable.</p>
      <button type="button" class="moment-action" data-cuelume-toggle="pulse" @click="retry">
        Try again
      </button>
    </div>
    <p v-else-if="!moments.length" class="text-sm">No moments yet.</p>
    <div v-else aria-label="Moment timeline">
      <MomentCard v-for="moment in moments" :key="moment.id" :moment="moment" />
      <p v-if="olderError" class="text-sm" role="alert">Couldn’t load older moments.</p>
      <button
        v-if="cursor"
        type="button"
        class="moment-action"
        :disabled="loadingOlder"
        data-cuelume-toggle="pulse"
        @click="loadOlder"
      >
        {{ loadingOlder ? 'Loading…' : 'Load older moments' }}
      </button>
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

.moment-action:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
