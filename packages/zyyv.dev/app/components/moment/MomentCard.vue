<script setup lang="ts">
import type { Moment, MomentReplyPreview } from '#shared/types/moment'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import MomentBody from './MomentBody.vue'
import MomentLike from './MomentLike.vue'
import MomentMedia from './MomentMedia.vue'
import MomentTime from './MomentTime.vue'

const {
  moment,
  reply,
  commentCount = 0,
  detail = false,
} = defineProps<{
  moment: Moment
  reply?: MomentReplyPreview
  commentCount?: number
  detail?: boolean
}>()
const path = computed(() => `/moments/${moment.id}`)
const transitionId = useState('moment-transition', () => '')
const selected = useState<Moment | null>('selected-moment', () => null)
const sharing = computed(() => transitionId.value === moment.id)

function selectMoment() {
  selected.value = moment
}

function openBody(event: MouseEvent) {
  if (detail || event.defaultPrevented || event.button !== 0) return
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const target = event.target
  if (!(target instanceof Element)) return
  if (
    target.closest(
      'a, button, input, select, textarea, summary, [contenteditable], [role="button"], [role="link"]',
    )
  )
    return
  if (window.getSelection()?.isCollapsed === false) return

  selectMoment()
  return navigateTo(path.value)
}
</script>

<template>
  <MotionRevealGroup
    as="article"
    class="moment-card"
    :class="{ 'moment-card--thread': reply && !detail }"
  >
    <div class="moment-card__avatar">
      <SiteAvatar placement="header" :class="{ 'moment-card__shared-avatar': sharing }" />
    </div>
    <div class="moment-card__content">
      <header class="moment-card__byline select-none" data-motion-reveal>
        <span class="moment-card__author">Chris</span>
        <span>@zyyv</span>
        <span aria-hidden="true">·</span>
        <MomentTime v-if="detail" :datetime="moment.createdAt" />
        <NuxtLink v-else :to="path" class="moment-card__date" @click="selectMoment">
          <MomentTime :datetime="moment.createdAt" />
        </NuxtLink>
      </header>
      <MomentBody
        v-if="moment.body"
        :class="{ 'cursor-pointer': !detail }"
        data-motion-reveal
        :moment="moment"
        :detail="detail"
        @click="openBody"
      />
      <MomentMedia
        v-if="moment.media.length"
        :key="moment.id"
        :attachments="moment.media"
        :eager="detail"
        :class="{ 'moment-card__shared-media': sharing }"
      />
      <div class="moment-card__actions mt-3 flex flex-wrap items-center gap-x-6" data-motion-reveal>
        <NuxtLink
          v-if="!detail"
          :to="`${path}#comments`"
          class="moment-card__comment select-none"
          @click="selectMoment"
        >
          <i class="i-hugeicons:bubble-chat" aria-hidden="true" /> Comments
          <span v-if="commentCount > 0" class="moment-card__comment-count"
            >· {{ commentCount }}</span
          >
        </NuxtLink>
        <MomentLike :key="moment.id" :moment="moment" />
      </div>
    </div>
    <template v-if="reply && !detail">
      <div class="moment-card__reply-avatar" aria-hidden="true">
        <img
          v-if="reply.author"
          :src="reply.author.avatarUrl"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <i v-else class="i-hugeicons:user" />
      </div>
      <div class="moment-card__reply">
        <header class="moment-card__byline select-none">
          <span class="moment-card__author">{{ reply.author?.login ?? 'Deleted user' }}</span>
          <span aria-hidden="true">·</span>
          <NuxtLink
            :to="`${path}#comments`"
            class="moment-card__date"
            aria-label="Read the conversation"
            @click="selectMoment"
          >
            <MomentTime :datetime="reply.createdAt" />
          </NuxtLink>
        </header>
        <p v-if="reply.excerpt">{{ reply.excerpt }}</p>
      </div>
    </template>
  </MotionRevealGroup>
</template>

<style scoped>
.moment-card {
  --moment-avatar-size: clamp(2.2rem, 9vw, 2.6rem);
  --moment-column-gap: clamp(0.65rem, 2.5vw, 0.95rem);
  --moment-content-inset: calc(var(--moment-avatar-size) + var(--moment-column-gap));
  --moment-thread-gap: 0.8rem;

  display: grid;
  grid-template-columns: var(--moment-avatar-size) minmax(0, 1fr);
  column-gap: var(--moment-column-gap);
  padding: clamp(0.95rem, 3vw, 1.35rem) 0;
  border-block-start: 1px solid color-mix(in srgb, currentColor 13%, transparent);
}

.moment-card--thread {
  row-gap: var(--moment-thread-gap);
}

.moment-card__avatar {
  position: relative;
}

.moment-card__avatar :deep(.site-avatar),
.moment-card__reply-avatar {
  width: var(--moment-avatar-size);
  height: var(--moment-avatar-size);
}

.moment-card--thread .moment-card__avatar::after {
  position: absolute;
  inset-block: calc(var(--moment-avatar-size) + 0.3rem) calc(0.3rem - var(--moment-thread-gap));
  inset-inline-start: 50%;
  border-inline-start: 1px dashed color-mix(in srgb, var(--post-muted) 50%, transparent);
  content: '';
}

.moment-card__reply-avatar {
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background-color: color-mix(in srgb, var(--post-muted) 14%, transparent);
}

.moment-card__reply-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.moment-card__reply p {
  display: -webkit-box;
  overflow: hidden;
  margin: 0.3rem 0 0;
  color: var(--post-ink);
  font-size: 0.9rem;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.moment-card__byline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.15rem 0.38rem;
  color: var(--post-muted);
  font-size: 0.825rem;
}

.moment-card__author {
  color: var(--post-heading);
  font-size: 0.95rem;
  font-weight: 650;
}

.moment-card__date,
.moment-card__comment {
  color: inherit;
  text-decoration: none;
}

.moment-card__actions {
  color: var(--post-muted);
  font-size: 0.8125rem;
}

.moment-card__comment {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2rem;
}

.moment-card__comment i {
  font-size: 1rem;
}

.moment-card__comment-count {
  color: color-mix(in srgb, var(--post-muted) 90%, var(--site-background-base));
  font-variant-numeric: tabular-nums;
}

@media (hover: hover) and (pointer: fine) {
  .moment-card__date:hover,
  .moment-card__comment:hover {
    color: var(--post-heading);
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .moment-card__avatar :deep(.moment-card__shared-avatar) {
    view-transition-name: moment-avatar;
  }

  .moment-card__shared-media {
    view-transition-name: moment-media;
  }
}
</style>
