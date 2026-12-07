<script setup lang="ts">
import { useTimeAgoIntl } from '@vueuse/core'
import type { PostComment } from '#shared/types/post-comments'
import user from '~/data/user.json'
import PostCommentMarkdown from './PostCommentMarkdown.vue'

const {
  comment,
  date,
  locale,
  deletedLabel,
  replyLabel,
  replyAction,
  replyDisabled = false,
  highlighted = false,
  compact = false,
  localReplyId,
} = defineProps<{
  comment: PostComment
  date: string
  locale: string
  deletedLabel: string
  replyLabel: string
  replyAction?: string
  replyDisabled?: boolean
  highlighted?: boolean
  compact?: boolean
  localReplyId?: string
}>()
const emit = defineEmits<{
  reply: []
  jump: [id: string]
}>()
const failedAvatar = shallowRef('')
const avatarUrl = computed(() => comment.author?.avatarUrl)
const avatarSize = computed(() => (compact ? 28 : 40))
const isAuthor = computed(() => comment.author?.login.toLowerCase() === user.github.toLowerCase())
const timeAgo = useTimeAgoIntl(() => comment.createdAt, {
  locale,
  insertSpace: !locale.startsWith('zh'),
})

function followReply(event: MouseEvent) {
  if (!localReplyId || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  emit('jump', localReplyId)
}
</script>

<template>
  <div
    :id="`post-comment-${comment.id}`"
    class="comment-entry"
    :class="{ 'comment-entry--compact': compact, 'comment-entry--highlighted': highlighted }"
    tabindex="-1"
  >
    <span class="comment-entry__avatar" aria-hidden="true">
      <img
        v-if="avatarUrl && avatarUrl !== failedAvatar"
        :src="avatarUrl"
        :width="avatarSize"
        :height="avatarSize"
        alt=""
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
        @error="failedAvatar = avatarUrl ?? ''"
      />
      <span v-else>{{ comment.author?.login.charAt(0).toUpperCase() || '?' }}</span>
    </span>
    <div class="comment-entry__content">
      <div class="comment-entry__byline">
        <div class="comment-entry__identity">
          <strong class="comment-entry__author">{{ comment.author?.login ?? deletedLabel }}</strong>
          <span v-if="isAuthor" class="comment-entry__badge">Author</span>
        </div>
        <a
          class="comment-entry__date"
          :href="comment.url"
          :title="date"
          target="_blank"
          rel="noopener noreferrer"
          data-cuelume-toggle="scan"
        >
          <time :datetime="comment.createdAt">{{ timeAgo }}</time>
        </a>
      </div>
      <a
        v-if="comment.replyTo"
        class="comment-entry__reply"
        :href="comment.replyTo.url"
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-hover="tick"
        :data-cuelume-toggle="localReplyId ? 'page' : 'scan'"
        @click="followReply"
      >
        <i class="i-hugeicons:arrow-turn-backward" aria-hidden="true" />
        {{ replyLabel }}
        <span>{{ comment.replyTo.login ? `@${comment.replyTo.login}` : deletedLabel }}</span>
      </a>
      <PostCommentMarkdown class="comment-entry__body" :nodes="comment.body" />
      <button
        v-if="replyAction"
        class="comment-entry__action"
        type="button"
        aria-controls="post-comment-composer"
        :disabled="replyDisabled"
        data-cuelume-toggle="page"
        data-cuelume-hover="tick"
        @click="emit('reply')"
      >
        {{ replyAction }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.comment-entry {
  --avatar-size: var(--comment-avatar-size);

  display: grid;
  grid-template-columns: var(--avatar-size) minmax(0, 1fr);
  gap: var(--comment-avatar-gap);
  scroll-margin-block-start: calc(var(--site-header-height) / 2);
}

.comment-entry:focus {
  outline: none;
}

.comment-entry--highlighted,
.comment-entry--highlighted:focus {
  outline: 1px solid color-mix(in srgb, var(--post-link) 55%, transparent);
  outline-offset: 0.35rem;
  border-radius: 0.25rem;
}

.comment-entry--compact {
  --avatar-size: 1.75rem;
}

.comment-entry__avatar {
  display: grid;
  width: var(--avatar-size);
  height: var(--avatar-size);
  overflow: hidden;
  place-items: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--post-heading) 12%, transparent);
  color: var(--post-heading);
  font-size: 0.75rem;
}

.comment-entry__avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.comment-entry__byline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.15rem 0.75rem;
}

.comment-entry__identity {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.45rem;
}

.comment-entry__author {
  color: var(--post-heading);
  font-weight: 650;
  overflow-wrap: anywhere;
}

.comment-entry__date {
  color: var(--post-muted);
  font-size: 0.8125rem;
  text-underline-offset: 0.22em;
}

.comment-entry__badge {
  padding: 0.035rem 0.4rem;
  border-radius: 0.25rem;
  background: color-mix(in srgb, var(--post-link) 12%, transparent);
  color: var(--post-link);
  font-size: 0.6875rem;
  font-weight: 650;
}

.comment-entry__reply {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.15rem 0.3rem;
  margin-block-start: 0.25rem;
  color: var(--post-muted);
  font-size: 0.8125rem;
}

.comment-entry__reply i {
  align-self: center;
  flex: none;
}

.comment-entry__reply span {
  color: var(--post-link);
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-underline-offset: 0.22em;
}

.comment-entry__action {
  display: block;
  margin-block-start: 0.25rem;
  padding: 0;
  border: 0;
  color: var(--post-muted);
  background: transparent;
  font: inherit;
  font-size: 0.8125rem;
}

.comment-entry__body {
  margin: 0.35rem 0 0;
}

@media (hover: hover) and (pointer: fine) {
  .comment-entry__action {
    opacity: 0;
    pointer-events: none;
  }

  .comment-entry:is(:hover, :focus-within) .comment-entry__action {
    opacity: 1;
    pointer-events: auto;
  }

  .comment-entry__reply:hover span,
  .comment-entry__action:hover {
    color: var(--post-link-hover);
  }
}
</style>
