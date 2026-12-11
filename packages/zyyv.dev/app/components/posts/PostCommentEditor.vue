<script setup lang="ts">
import { play } from 'cuelume'
import { POST_COMMENT_MAX_LENGTH } from '#shared/types/post-comments'
import type { PostCommentNode } from '#shared/types/post-comments'
import PostCommentMarkdown from './PostCommentMarkdown.vue'

const { chinese, disabled, describedBy } = defineProps<{
  chinese: boolean
  disabled: boolean
  describedBy?: string
}>()
const markdown = defineModel<string>({ required: true })
const input = useTemplateRef<HTMLTextAreaElement>('input')
const preview = shallowRef(false)
const loading = shallowRef(false)
const failed = shallowRef(false)
const rendered = shallowRef<PostCommentNode[]>([])
let previewRequest: AbortController | undefined
onScopeDispose(() => previewRequest?.abort())

const text = chinese
  ? {
      write: '编辑',
      preview: '预览',
      loading: '正在生成预览…',
      empty: '暂无内容可预览。',
      error: '预览加载失败。',
      retry: '重试',
      helper: 'Markdown 语法',
      bold: '加粗',
      italic: '斜体',
      code: '代码',
      link: '链接',
      quote: '引用',
      placeholder: '文本',
    }
  : {
      write: 'Write',
      preview: 'Preview',
      loading: 'Rendering preview…',
      empty: 'Nothing to preview yet.',
      error: 'Could not load preview.',
      retry: 'Retry',
      helper: 'Markdown syntax',
      bold: 'Bold',
      italic: 'Italic',
      code: 'Code',
      link: 'Link',
      quote: 'Quote',
      placeholder: 'text',
    }

const tools = [
  { label: text.bold, icon: 'i-hugeicons:text-bold', before: '**', after: '**' },
  { label: text.italic, icon: 'i-hugeicons:text-italic', before: '*', after: '*' },
  { label: text.code, icon: 'i-hugeicons:source-code', before: '`', after: '`' },
  { label: text.quote, icon: 'i-hugeicons:quote-down', before: '', after: '' },
  { label: text.link, icon: 'i-hugeicons:link-01', before: '[', after: '](https://)' },
]

async function write(focus = false) {
  previewRequest?.abort()
  preview.value = false
  await nextTick()
  if (focus) input.value?.focus({ preventScroll: true })
}

async function focusInput() {
  await write()
  const element = input.value
  if (!element) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'instant' : 'smooth' })
  element.focus({ preventScroll: true })
}

defineExpose({ focusInput })

async function showPreview() {
  previewRequest?.abort()
  preview.value = true
  failed.value = false
  rendered.value = []
  loading.value = false
  if (!markdown.value.trim()) return

  const controller = new AbortController()
  previewRequest = controller
  loading.value = true
  try {
    const nodes = await $fetch('/api/post-comment-preview', {
      method: 'POST',
      body: { markdown: markdown.value },
      signal: controller.signal,
    })
    if (!controller.signal.aborted) rendered.value = nodes
  } catch {
    if (controller.signal.aborted) return
    failed.value = true
    play('error')
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

async function insertSyntax(option: (typeof tools)[number]) {
  const element = input.value
  if (!element) return
  const start = element.selectionStart
  const end = element.selectionEnd
  const selected = markdown.value.slice(start, end)
  let before = option.before
  let value = selected || text.placeholder
  let after = option.after
  if (option.label === text.quote) {
    before = start > 0 && markdown.value[start - 1] !== '\n' ? '\n> ' : '> '
    value = value.replaceAll('\n', '\n> ')
  } else if (option.label === text.code && value.includes('\n')) {
    before = '\n```\n'
    after = '\n```\n'
  }
  const updated =
    markdown.value.slice(0, start) + before + value + after + markdown.value.slice(end)
  if (updated.length > POST_COMMENT_MAX_LENGTH) return
  markdown.value = updated
  await nextTick()
  element.focus({ preventScroll: true })
  const selectionStart = start + before.length
  if (option.label === text.link && selected) {
    element.setSelectionRange(
      selectionStart + value.length + 2,
      selectionStart + value.length + after.length - 1,
    )
  } else {
    element.setSelectionRange(selectionStart, selectionStart + value.length)
  }
}
</script>

<template>
  <div class="comment-editor">
    <div class="comment-editor__bar">
      <div class="comment-editor__modes">
        <button
          type="button"
          :aria-pressed="!preview"
          data-cuelume-toggle="toggle"
          @click="write(true)"
        >
          {{ text.write }}
        </button>
        <button
          type="button"
          :aria-pressed="preview"
          data-cuelume-toggle="toggle"
          @click="showPreview"
        >
          {{ text.preview }}
        </button>
      </div>
      <div v-if="!preview" class="comment-editor__tools">
        <button
          v-for="tool in tools"
          :key="tool.icon"
          type="button"
          :aria-label="tool.label"
          :title="tool.label"
          :disabled="disabled"
          data-cuelume-toggle="toggle"
          data-cuelume-hover="tick"
          @click="insertSyntax(tool)"
        >
          <i :class="tool.icon" aria-hidden="true" />
        </button>
      </div>
      <a
        v-else
        class="comment-editor__help"
        href="https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax"
        target="_blank"
        rel="noopener noreferrer"
        data-cuelume-toggle="scan"
        data-cuelume-hover="tick"
        >{{ text.helper }}</a
      >
    </div>
    <textarea
      v-if="!preview"
      id="post-comment-body"
      ref="input"
      v-model="markdown"
      rows="3"
      required
      :maxlength="POST_COMMENT_MAX_LENGTH"
      :disabled="disabled"
      :aria-describedby="describedBy"
      class="comment-editor__surface"
    />
    <div v-else class="comment-editor__surface comment-editor__preview" :aria-busy="loading">
      <p v-if="loading" role="status">{{ text.loading }}</p>
      <div v-else-if="failed" class="comment-editor__error">
        <p role="status">{{ text.error }}</p>
        <button type="button" data-cuelume-toggle="pulse" @click="showPreview">
          {{ text.retry }}
        </button>
      </div>
      <PostCommentMarkdown v-else-if="markdown.trim() && rendered.length" :nodes="rendered" />
      <p v-else>{{ text.empty }}</p>
    </div>
  </div>
</template>

<style scoped>
.comment-editor {
  display: grid;
  min-width: 0;
  gap: 0.3rem;
}

.comment-editor__bar,
.comment-editor__modes,
.comment-editor__tools,
.comment-editor__error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.15rem;
}

.comment-editor__bar {
  justify-content: space-between;
  gap: 0.25rem 0.6rem;
}

.comment-editor button {
  padding: 0.25rem 0.5rem;
  border: 0;
  border-radius: 0.25rem;
  background: transparent;
  color: var(--post-muted);
  font: inherit;
  font-size: 0.8125rem;
}

.comment-editor__modes button[aria-pressed='true'] {
  background: color-mix(in srgb, var(--post-heading) 10%, transparent);
  color: var(--post-heading);
}

.comment-editor__tools button {
  display: grid;
  min-width: 1.75rem;
  min-height: 1.75rem;
  padding: 0.25rem;
  place-items: center;
}

.comment-editor__tools i {
  font-size: 0.8125rem;
}

.comment-editor__help {
  color: var(--post-link);
  font-size: 0.8125rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.comment-editor__surface {
  width: 100%;
  min-width: 0;
  min-height: 7rem;
  padding: 0.75rem 0.875rem;
  border: 1px solid color-mix(in srgb, var(--post-muted) 24%, transparent);
  border-radius: 0.25rem;
  background: transparent;
  color: var(--post-heading);
  font: inherit;
}

textarea.comment-editor__surface {
  display: block;
  resize: vertical;
  border-radius: 0.5rem;
  background-color: color-mix(in srgb, var(--post-heading) 4%, transparent);
  font-size: 1rem;
}

textarea.comment-editor__surface:focus {
  outline: 2px solid color-mix(in srgb, var(--post-heading) 65%, transparent);
  outline-offset: -2px;
  background-color: color-mix(in srgb, var(--post-heading) 8%, transparent);
}

.comment-editor__preview p {
  margin: 0;
}

@media (hover: hover) and (pointer: fine) {
  .comment-editor__tools button:hover,
  .comment-editor__help:hover {
    color: var(--post-link-hover);
  }
}
</style>
