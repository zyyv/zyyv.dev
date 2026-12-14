<script setup lang="ts">
import PostsIndex from '~/components/posts/PostsIndex.vue'

const {
  data: posts,
  status,
  refresh,
} = await useLazyAsyncData('posts-index', () => $fetch('/api/posts'))
const loading = computed(
  () => !posts.value && (status.value === 'idle' || status.value === 'pending'),
)

useSeoMeta({
  title: 'Posts - Chris',
  description: 'Notes on front-end tooling, open source, and the details discovered along the way.',
  ogType: 'website',
  ogTitle: 'Posts - Chris',
  ogDescription:
    'Notes on front-end tooling, open source, and the details discovered along the way.',
  ogImage: 'https://zyyv.dev/og.png#1',
  ogUrl: 'https://zyyv.dev/posts',
  twitterTitle: 'Posts - Chris',
  twitterDescription:
    'Notes on front-end tooling, open source, and the details discovered along the way.',
  twitterImage: 'https://zyyv.dev/og.png#1',
})

useHead({
  link: [{ rel: 'canonical', href: 'https://zyyv.dev/posts' }],
})
</script>

<template>
  <section class="interior-shell interior-shell--reading" aria-label="Posts">
    <PageHeader
      title="Posts"
      eyebrow="Notes / archive"
      description="Notes on front-end tooling, open source, and the details discovered along the way."
    />
    <SiteLoading :active="loading" variant="posts" label="Loading posts…">
      <div v-if="status === 'error'" class="text-sm">
        <p role="alert">Posts could not be loaded.</p>
        <button type="button" class="underline" @click="refresh()">Try again</button>
      </div>
      <PostsIndex v-else :posts="posts ?? []" />
    </SiteLoading>
  </section>
</template>
