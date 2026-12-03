<script setup lang="ts">
import type { PostCommentNode } from '#shared/types/post-comments'
import PostCommentMarkdownNodes from './PostCommentMarkdownNodes.vue'

defineProps<{ nodes: PostCommentNode[] }>()
</script>

<template>
  <div class="comment-markdown">
    <PostCommentMarkdownNodes :nodes="nodes" />
  </div>
</template>

<style scoped>
.comment-markdown {
  color: var(--post-ink);
  overflow-wrap: anywhere;
}

.comment-markdown :deep(:is(p, pre, blockquote, ul, ol, table, h1, h2, h3, h4, h5, h6)) {
  margin: 0 0 0.6em;
}

.comment-markdown :deep(:last-child) {
  margin-block-end: 0;
}

.comment-markdown :deep(:is(h1, h2, h3, h4, h5, h6)) {
  color: var(--post-heading);
  font-size: 1.05em;
  font-weight: 650;
}

.comment-markdown :deep(a) {
  color: var(--post-link);
  text-decoration: underline;
  text-underline-offset: 0.22em;
}

.comment-markdown :deep(blockquote) {
  padding: 0.35rem 0.7rem;
  border-inline-start: 2px solid color-mix(in srgb, var(--post-link) 45%, transparent);
  background: color-mix(in srgb, var(--post-heading) 6%, transparent);
  color: var(--post-muted);
}

.comment-markdown :deep(:is(pre, :not(pre) > code)) {
  border-radius: 0.25rem;
  background: color-mix(in srgb, var(--post-heading) 9%, transparent);
}

.comment-markdown :deep(:not(pre) > code) {
  padding: 0.14em 0.3em;
}

.comment-markdown :deep(pre) {
  overflow: auto;
  padding: 0.65rem 0.8rem;
  white-space: pre;
}

.comment-markdown :deep(ul) {
  padding-inline-start: 1.35em;
  list-style: disc;
}

.comment-markdown :deep(ol) {
  padding-inline-start: 1.35em;
  list-style: decimal;
}

.comment-markdown :deep(table) {
  display: block;
  max-width: 100%;
  overflow: auto;
  border-collapse: collapse;
}

.comment-markdown :deep(:is(th, td)) {
  padding: 0.2rem 0.45rem;
  border: 1px solid color-mix(in srgb, var(--post-muted) 24%, transparent);
}

.comment-markdown :deep(img) {
  max-width: 100%;
  height: auto;
}

@media (hover: hover) and (pointer: fine) {
  .comment-markdown :deep(a:hover) {
    color: var(--post-link-hover);
  }
}
</style>
