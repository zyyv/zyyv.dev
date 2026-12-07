<script setup lang="ts">
definePageMeta({ hideFooter: true, glassHeader: true })

useSeoMeta({
  title: 'Projects - Chris',
  description: 'Open-source projects and experiments by Chris.',
  ogType: 'website',
  ogTitle: 'Projects - Chris',
  ogDescription: 'Open-source projects and experiments by Chris.',
  ogImage: 'https://zyyv.dev/og.png#1',
  ogUrl: 'https://zyyv.dev/projects',
  twitterTitle: 'Projects - Chris',
  twitterDescription: 'Open-source projects and experiments by Chris.',
  twitterImage: 'https://zyyv.dev/og.png#1',
})

useHead({
  link: [{ rel: 'canonical', href: 'https://zyyv.dev/projects' }],
})
</script>

<template>
  <Projects />
</template>
