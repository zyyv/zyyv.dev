<script setup lang="ts">
import { play } from 'cuelume'
import type { MomentDiscussionPreview } from '#shared/types/moment'
import type { PostComment } from '#shared/types/post-comments'
import PostCommentEditor from './PostCommentEditor.vue'
import PostCommentThread from './PostCommentThread.vue'

const {
  path,
  language,
  hideHeader = false,
} = defineProps<{ path: string; language: string; hideHeader?: boolean }>()
const momentId = path.startsWith('/moment/') ? path.slice('/moment/'.length) : null
const momentDiscussions = momentId
  ? useState<Record<string, MomentDiscussionPreview | null>>('moment-discussion-previews', () =>
      shallowRef({}),
    )
  : null
const route = useRoute()
const categoryUrl = 'https://github.com/zyyv/zyyv.dev/discussions/categories/posts'
const signInUrl = `/auth/github?${new URLSearchParams({ post: path })}`
const chinese = language.toLowerCase().startsWith('zh')
const dateFormat = new Intl.DateTimeFormat(chinese ? 'zh-CN' : 'en', {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const text = chinese
  ? {
      heading: '评论',
      github: '在 GitHub 上查看',
      loading: '正在加载评论…',
      unavailable: '暂时无法加载评论。',
      retry: '重试',
      empty: '还没有评论。',
      locked: '这篇文章的讨论已锁定。',
      signIn: '使用 GitHub 登录',
      signOut: '退出',
      permission: '登录后，评论将以你的 GitHub 身份公开发布到本站仓库的 Discussions。',
      signInError: 'GitHub 登录未完成，请重试。',
      comment: '你的评论',
      send: '发布',
      sendLabel: '发表评论',
      sendReplyLabel: '发布回复',
      sending: '发布中',
      busy: '讨论正在创建，请稍后重试。',
      denied: 'GitHub 拒绝了这条评论。请检查讨论状态与账号权限。',
      failed: '评论发送失败。重试前可先在 GitHub 上确认是否已发布。',
      signOutError: '暂时无法退出，请重试。',
      signedOut: '站内评论登录暂不可用。',
      deleted: '已删除的用户',
      replies: '回复',
      replyTo: '回复',
      reply: '回复',
      cancelReply: '取消回复',
      replyMissing: '这条评论已不可回复。',
      moreReplies: '加载更多回复',
      replyError: '暂时无法加载更多回复，请重试。',
    }
  : {
      heading: 'Comments',
      github: 'View on GitHub',
      loading: 'Loading comments…',
      unavailable: 'Comments are temporarily unavailable.',
      retry: 'Retry',
      empty: 'No comments yet.',
      locked: 'This discussion is locked.',
      signIn: 'Sign in with GitHub',
      signOut: 'Sign out',
      permission:
        'Comments are posted publicly to this site’s GitHub Discussions under your GitHub account.',
      signInError: 'GitHub sign-in did not complete. Try again.',
      comment: 'Your comment',
      send: 'Post',
      sendLabel: 'Post comment',
      sendReplyLabel: 'Post reply',
      sending: 'Posting',
      busy: 'The discussion is being created. Try again in a moment.',
      denied:
        'GitHub declined the comment. Check the discussion status and your account permissions.',
      failed: 'Could not confirm your comment. Check GitHub before posting it again.',
      signOutError: 'Could not sign out. Try again.',
      signedOut: 'Comment sign-in is currently unavailable.',
      deleted: 'Deleted user',
      replies: 'Replies',
      replyTo: 'Replying to',
      reply: 'Reply',
      cancelReply: 'Cancel reply',
      replyMissing: 'This comment is no longer available for replies.',
      moreReplies: 'Load more replies',
      replyError: 'Could not load more replies. Try again.',
    }

const { data, status, refresh } = await useLazyFetch('/api/post-comments', {
  key: `post-comments:${path}`,
  query: { post: path },
  server: false,
})
const draft = shallowRef('')
const replyTarget = shallowRef<PostComment | null>(null)
const replyDrafts = reactive(new Map<string, string>())
const replyPreview = computed(() => replyTarget.value?.excerpt)
const composerText = computed({
  get: () => (replyTarget.value ? (replyDrafts.get(replyTarget.value.id) ?? '') : draft.value),
  set: (value: string) => {
    if (replyTarget.value) replyDrafts.set(replyTarget.value.id, value)
    else draft.value = value
  },
})
const composer = useTemplateRef<InstanceType<typeof PostCommentEditor>>('composer')
const action = shallowRef<'submit' | 'sign-out' | null>(null)
const message = shallowRef(route.query.comment_auth === 'failed' ? text.signInError : '')
const highlightedId = shallowRef<string | null>(null)
const { start: scheduleHighlightClear } = useTimeoutFn(
  () => {
    highlightedId.value = null
  },
  3000,
  {
    immediate: false,
  },
)

function scrollTo(element: HTMLElement) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'instant' : 'smooth' })
  element.focus({ preventScroll: true })
}

function showComment(id: string) {
  const element = document.getElementById(`post-comment-${id}`)
  if (!element) return

  highlightedId.value = id
  scrollTo(element)
  scheduleHighlightClear()
}

async function startReply(comment: PostComment) {
  if (!data.value?.login || action.value || data.value.discussion?.locked) return
  replyTarget.value = comment
  message.value = ''
  await nextTick()
  await composer.value?.focusInput()
}

function cancelReply() {
  const target = replyTarget.value
  replyTarget.value = null
  message.value = ''
  if (target) {
    const entry = document.getElementById(`post-comment-${target.id}`)
    const button = entry?.querySelector<HTMLButtonElement>('.comment-entry__action')
    if (button) scrollTo(button)
  }
}

async function retry() {
  await refresh()
  play(status.value === 'success' ? 'success' : 'error')
}

async function submit() {
  if (!data.value?.login || !composerText.value.trim() || action.value) return
  const target = replyTarget.value
  action.value = 'submit'
  message.value = ''
  try {
    const { comment, discussionUrl, threadId, commentCount } = await $fetch('/api/post-comments', {
      method: 'POST',
      body: { post: path, body: composerText.value, replyTo: target?.id },
    })
    if (data.value) {
      const previous = data.value.discussion?.comments ?? []
      if (momentId && momentDiscussions) {
        const cached = momentDiscussions.value[momentId]
        const firstReply = !threadId && !previous.length ? comment : cached?.firstReply
        if (cached || firstReply) {
          momentDiscussions.value = {
            ...momentDiscussions.value,
            [momentId]: {
              commentCount,
              firstReply: firstReply && {
                author: firstReply.author,
                createdAt: firstReply.createdAt,
                excerpt: firstReply.excerpt,
              },
            },
          }
        }
      }
      data.value = {
        ...data.value,
        discussion: {
          url: discussionUrl,
          locked: false,
          comments: threadId
            ? previous.map((thread) =>
                thread.id === threadId
                  ? {
                      ...thread,
                      replies: {
                        ...thread.replies,
                        comments: [
                          ...thread.replies.comments.filter((item) => item.id !== comment.id),
                          comment,
                        ],
                      },
                    }
                  : thread,
              )
            : [
                ...previous.filter((item) => item.id !== comment.id),
                { ...comment, replies: { comments: [], nextCursor: null } },
              ].slice(-30),
        },
      }
    }
    if (target) {
      replyDrafts.delete(target.id)
      replyTarget.value = null
      await nextTick()
      showComment(comment.id)
    } else {
      draft.value = ''
    }
    play('success')
  } catch (error) {
    const code = error instanceof Error && 'statusCode' in error ? error.statusCode : undefined
    if (code === 401 && data.value) {
      data.value = { ...data.value, login: null }
      message.value = text.signInError
    } else {
      message.value =
        code === 409
          ? text.busy
          : code === 403
            ? text.denied
            : code === 404 && target
              ? text.replyMissing
              : text.failed
    }
    play('error')
  } finally {
    action.value = null
  }
}

async function signOut() {
  if (action.value) return
  action.value = 'sign-out'
  message.value = ''
  try {
    await $fetch('/api/post-comments', { method: 'DELETE' })
    if (data.value) data.value = { ...data.value, login: null }
    replyTarget.value = null
    play('success')
  } catch {
    message.value = text.signOutError
    play('error')
  } finally {
    action.value = null
  }
}
</script>

<template>
  <section
    :id="hideHeader ? undefined : 'comments'"
    class="post-comments"
    :aria-labelledby="hideHeader ? undefined : 'post-comments-heading'"
    :aria-label="hideHeader ? text.heading : undefined"
  >
    <header v-if="!hideHeader" class="post-comments__header">
      <h2 id="post-comments-heading" class="post-comments__heading">{{ text.heading }}</h2>
      <a
        class="post-comments__link post-comments__github"
        :href="data?.discussion?.url ?? categoryUrl"
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-hover="tick"
        data-cuelume-toggle="scan"
      >
        {{ text.github }}
        <i class="i-hugeicons:arrow-up-right-02" aria-hidden="true" />
      </a>
    </header>

    <p v-if="status === 'pending'" role="status">{{ text.loading }}</p>
    <div v-else-if="status === 'error'" class="post-comments__row">
      <p role="status">{{ text.unavailable }}</p>
      <button
        type="button"
        class="post-comments__button"
        data-cuelume-toggle="pulse"
        @click="retry"
      >
        {{ text.retry }}
      </button>
    </div>
    <template v-else-if="data">
      <ol v-if="data.discussion?.comments.length" class="post-comments__list" role="list">
        <PostCommentThread
          v-for="comment in data.discussion.comments"
          :key="comment.id"
          :thread="comment"
          :path="path"
          :date-format="dateFormat"
          :labels="text"
          :can-reply="Boolean(data.login && !data.discussion.locked)"
          :busy="action !== null"
          :highlighted-id="highlightedId"
          @reply="startReply"
          @jump="showComment"
        />
      </ol>
      <p v-else>{{ text.empty }}</p>

      <p v-if="message" role="alert">{{ message }}</p>
      <p v-if="data.discussion?.locked">{{ text.locked }}</p>

      <form
        v-else-if="data.login"
        id="post-comment-composer"
        class="post-comments__form"
        @submit.prevent="submit"
      >
        <div class="post-comments__row post-comments__form-header">
          <label for="post-comment-body">
            {{ replyTarget ? text.replyTo : text.comment }}
            <template v-if="replyTarget">
              {{ replyTarget.author ? `@${replyTarget.author.login}` : text.deleted }}
            </template>
          </label>
          <span class="post-comments__account">@{{ data.login }}</span>
        </div>
        <blockquote v-if="replyPreview" id="post-reply-preview" class="post-comments__preview">
          {{ replyPreview }}
        </blockquote>
        <PostCommentEditor
          :key="replyTarget?.id ?? 'comment'"
          ref="composer"
          v-model="composerText"
          :chinese="chinese"
          :disabled="action !== null"
          :described-by="replyPreview ? 'post-reply-preview' : undefined"
        />
        <div class="post-comments__row post-comments__form-footer">
          <button
            v-if="replyTarget"
            type="button"
            class="post-comments__link"
            :disabled="action !== null"
            data-cuelume-hover="tick"
            data-cuelume-toggle="droplet"
            @click="cancelReply"
          >
            {{ text.cancelReply }}
          </button>
          <button
            v-else
            type="button"
            class="post-comments__link"
            :disabled="action !== null"
            data-cuelume-hover="tick"
            data-cuelume-toggle="droplet"
            @click="signOut"
          >
            {{ text.signOut }}
          </button>
          <button
            type="submit"
            class="post-comments__button post-comments__send"
            :disabled="action !== null || !composerText.trim()"
            :aria-label="
              action === 'submit'
                ? text.sending
                : replyTarget
                  ? text.sendReplyLabel
                  : text.sendLabel
            "
            data-cuelume-toggle="pulse"
          >
            <i class="i-hugeicons:sent" aria-hidden="true" />
            {{ action === 'submit' ? text.sending : replyTarget ? text.reply : text.send }}
          </button>
        </div>
      </form>

      <div v-else-if="data.canSignIn" class="post-comments__form">
        <p>{{ text.permission }}</p>
        <a
          class="post-comments__button"
          :href="signInUrl"
          data-cuelume-hover="tick"
          data-cuelume-toggle="scan"
          >{{ text.signIn }}</a
        >
      </div>
      <p v-else>{{ text.signedOut }}</p>
    </template>
  </section>
</template>

<style scoped>
.post-comments {
  --comment-avatar-size: 2.5rem;
  --comment-avatar-gap: clamp(0.625rem, 2.4vw, 0.875rem);
  --comment-surface: color-mix(in srgb, var(--post-heading) 7%, transparent);

  max-width: 42rem;
  padding: clamp(1.25rem, 3vw, 2rem) 0 clamp(4rem, 9vw, 7rem);
  border-block-start: 1px dashed color-mix(in srgb, var(--post-muted) 50%, transparent);
  scroll-margin-top: calc(var(--site-header-height) + 1rem);
  color: var(--post-muted);
  font-size: 0.9375rem;
  line-height: 1.65;
}

.post-comments > p,
.post-comments__form > p {
  margin: 0;
  overflow-wrap: anywhere;
}

.post-comments__header,
.post-comments__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem 1rem;
}

.post-comments__header {
  justify-content: space-between;
  margin-bottom: clamp(1.5rem, 4vw, 2.25rem);
}

.post-comments__heading {
  margin: 0;
  color: var(--post-heading);
  font-size: clamp(1.75rem, 3.75vw, 2.5rem);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1.1;
}

.post-comments__github {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  white-space: nowrap;
}

.post-comments__github i {
  flex: none;
  font-size: 1em;
}

.post-comments__list {
  display: grid;
  gap: clamp(1.375rem, 4vw, 2.25rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

.post-comments > [role='alert'] {
  margin-block-start: 1rem;
  color: var(--post-heading);
}

.post-comments__form {
  display: grid;
  gap: 0.8rem;
  margin-block-start: clamp(1.5rem, 4vw, 2.5rem);
  padding: clamp(0.875rem, 3vw, 1.375rem);
  border-radius: 0.5rem;
  background: var(--comment-surface);
}

.post-comments__form-header,
.post-comments__form-footer {
  justify-content: space-between;
}

.post-comments__form label {
  color: var(--post-heading);
  font-weight: 650;
}

.post-comments__account {
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}

.post-comments__preview {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  padding-inline-start: 0.65rem;
  border-inline-start: 2px solid color-mix(in srgb, var(--post-link) 45%, transparent);
  color: var(--post-muted);
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.post-comments__link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--post-link);
  font: inherit;
  font-size: 0.875rem;
  text-decoration: underline;
  text-underline-offset: 0.22em;
}

.post-comments__button {
  justify-self: start;
  padding: 0.48rem 0.9rem;
  border: 0;
  border-radius: 0.25rem;
  background: var(--post-heading);
  color: var(--site-background-base);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 650;
  text-decoration: none;
}

.post-comments__button:disabled {
  background: color-mix(in srgb, var(--post-heading) 13%, transparent);
  color: var(--post-muted);
}

.post-comments__send {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.post-comments__send i {
  font-size: 1em;
}

@media (hover: hover) and (pointer: fine) {
  .post-comments__link:hover {
    color: var(--post-link-hover);
  }
}
</style>
