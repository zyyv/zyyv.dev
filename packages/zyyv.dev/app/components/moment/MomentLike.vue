<script setup lang="ts">
import type { Moment, MomentLike } from '#shared/types/moment'

const { moment } = defineProps<{ moment: Moment }>()
const change = useState<MomentLike | null>(`moment-like:${moment.id}`, () => null)
const pending = useState(`moment-like-pending:${moment.id}`, () => false)
const failed = shallowRef(false)
const state = computed(() => change.value ?? moment)

async function toggleLike() {
  if (pending.value) return
  const previous = change.value
  const liked = !state.value.liked
  const save = () =>
    $fetch<MomentLike>(`/api/moments/${moment.id}/like`, {
      method: 'PUT',
      body: { liked },
      timeout: 10000,
    })

  failed.value = false
  pending.value = true
  change.value = { liked, likeCount: state.value.likeCount + (liked ? 1 : -1) }
  try {
    // Let the first response establish the visitor cookie before another tab writes.
    change.value = navigator.locks
      ? await navigator.locks.request('moment-like', save)
      : await save()
  } catch {
    change.value = previous
    failed.value = true
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <button
    type="button"
    class="moment-like inline-flex min-h-9 min-w-11 items-center gap-1.5 border-0 bg-transparent p-0 cursor-pointer @hover:opacity-80"
    :aria-pressed="state.liked"
    :aria-busy="pending"
    :aria-label="`Like, ${state.likeCount} ${state.likeCount === 1 ? 'like' : 'likes'}`"
    :disabled="pending"
    @click="toggleLike"
  >
    <svg
      class="size-4.5"
      viewBox="0 0 24 24"
      :fill="state.liked ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        d="M12 21C9 18.6 2 14 2 8.3A5.4 5.4 0 0 1 12 5.4a5.4 5.4 0 0 1 10 2.9C22 14 15 18.6 12 21Z"
      />
    </svg>
    {{ state.likeCount }}
  </button>
  <span v-if="failed" role="alert" class="text-xs select-none">Couldn’t save. Try again.</span>
</template>

<style scoped>
.moment-like {
  color: inherit;
  font: inherit;
  font-variant-numeric: tabular-nums;
}

.moment-like[aria-pressed='true'] {
  color: #a12c50;
}

:global(.dark .moment-like[aria-pressed='true']) {
  color: #ff91ae;
}
</style>
