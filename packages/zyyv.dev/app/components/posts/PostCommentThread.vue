<script setup lang="ts">
import { play } from 'cuelume'
import type {
  PostComment,
  PostCommentReplies,
  PostCommentThread,
} from '#shared/types/post-comments'
import PostCommentEntry from './PostCommentEntry.vue'

const { thread, path, dateFormat, labels, canReply, busy, highlightedId } = defineProps<{
  thread: PostCommentThread
  path: string
  dateFormat: Intl.DateTimeFormat
  canReply: boolean
  busy: boolean
  highlightedId: string | null
  labels: {
    deleted: string
    replies: string
    replyTo: string
    reply: string
    moreReplies: string
    loading: string
    replyError: string
  }
}>()
const emit = defineEmits<{
  reply: [comment: PostComment]
  jump: [id: string]
}>()
const locale = dateFormat.resolvedOptions().locale

const loadedPage = shallowRef<PostCommentReplies>()
const loading = shallowRef(false)
const failed = shallowRef(false)
const controller = new AbortController()
onScopeDispose(() => controller.abort())

const replies = computed(() => {
  if (!loadedPage.value) return thread.replies
  const comments = new Map(loadedPage.value.comments.map((reply) => [reply.id, reply]))
  for (const reply of thread.replies.comments) comments.set(reply.id, reply)
  return {
    comments: [...comments.values()].sort((previous, next) =>
      previous.createdAt.localeCompare(next.createdAt),
    ),
    nextCursor: loadedPage.value.nextCursor,
  }
})
const visibleComments = computed(
  () => new Map([thread, ...replies.value.comments].map((comment) => [comment.url, comment.id])),
)

async function loadMore() {
  const after = replies.value.nextCursor
  if (!after || loading.value) return

  loading.value = true
  failed.value = false
  try {
    const page = await $fetch('/api/post-comment-replies', {
      query: { post: path, parent: thread.id, after },
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    loadedPage.value = {
      comments: [...(loadedPage.value?.comments ?? []), ...page.comments],
      nextCursor: page.nextCursor,
    }
    play('success')
  } catch {
    if (controller.signal.aborted) return
    failed.value = true
    play('error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <li class="comment-thread">
    <PostCommentEntry
      :comment="thread"
      :date="dateFormat.format(new Date(thread.createdAt))"
      :locale="locale"
      :deleted-label="labels.deleted"
      :reply-label="labels.replyTo"
      :reply-action="canReply ? labels.reply : undefined"
      :reply-disabled="busy"
      :highlighted="highlightedId === thread.id"
      @reply="emit('reply', thread)"
    />
    <div v-if="replies.comments.length || replies.nextCursor" class="comment-thread__replies">
      <ol
        v-if="replies.comments.length"
        class="comment-thread__list"
        role="list"
        :aria-label="labels.replies"
      >
        <li v-for="reply in replies.comments" :key="reply.id">
          <PostCommentEntry
            :comment="reply"
            :date="dateFormat.format(new Date(reply.createdAt))"
            :locale="locale"
            :deleted-label="labels.deleted"
            :reply-label="labels.replyTo"
            :reply-action="canReply ? labels.reply : undefined"
            :reply-disabled="busy"
            :highlighted="highlightedId === reply.id"
            :local-reply-id="visibleComments.get(reply.replyTo?.url ?? '')"
            compact
            @reply="emit('reply', reply)"
            @jump="emit('jump', $event)"
          />
        </li>
      </ol>
      <p v-if="failed" class="comment-thread__error" role="status">{{ labels.replyError }}</p>
      <button
        v-if="replies.nextCursor"
        type="button"
        class="comment-thread__more"
        :disabled="loading"
        :aria-busy="loading"
        :aria-label="loading ? labels.loading : undefined"
        @click="loadMore"
      >
        <SiteLoading :active="loading" :label="labels.loading" variant="mark" />
        {{ loading ? labels.loading : labels.moreReplies }}
      </button>
    </div>
  </li>
</template>

<style scoped>
.comment-thread {
  position: relative;
}

.comment-thread:has(.comment-thread__replies)::before {
  position: absolute;
  inset-block: calc(var(--comment-avatar-size) + 0.3rem) 0;
  inset-inline-start: calc((var(--comment-avatar-size) - 1px) / 2);
  width: 1px;
  background: color-mix(in srgb, var(--post-muted) 46%, transparent);
  content: '';
}

.comment-thread__replies {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  margin-block-start: 1rem;
  margin-inline-start: calc(var(--comment-avatar-size) + var(--comment-avatar-gap));
}

.comment-thread__list {
  display: grid;
  justify-self: stretch;
  gap: 1.15rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.comment-thread__more {
  padding: 0.35rem 0;
  border: 0;
  background: transparent;
  color: var(--post-link);
  font: inherit;
  font-size: 0.875rem;
  text-decoration: underline;
  text-underline-offset: 0.22em;
}

.comment-thread__error {
  margin: 0;
  color: var(--post-muted);
  font-size: 0.875rem;
}
</style>
