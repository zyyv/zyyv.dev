<script setup lang="ts">
import type { PostCommentNode } from '#shared/types/post-comments'

defineProps<{ nodes: PostCommentNode[] }>()
</script>

<template>
  <template v-for="(node, index) in nodes" :key="index">
    <template v-if="typeof node === 'string'">{{ node }}</template>
    <a
      v-else-if="node.tag === 'a'"
      :href="node.href"
      target="_blank"
      rel="noopener noreferrer"
      data-cuelume-toggle="scan"
      data-cuelume-hover="tick"
    >
      <PostCommentMarkdownNodes :nodes="node.children" />
    </a>
    <img
      v-else-if="node.tag === 'img'"
      :src="node.src"
      :alt="node.alt ?? ''"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
    />
    <input v-else-if="node.tag === 'input'" type="checkbox" :checked="node.checked" disabled />
    <component :is="node.tag" v-else :start="node.start">
      <PostCommentMarkdownNodes v-if="node.children.length" :nodes="node.children" />
    </component>
  </template>
</template>
