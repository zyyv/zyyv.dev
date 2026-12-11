<script setup lang="ts">
const { label, to } = defineProps<{ label: string; to: string }>()
const router = useRouter()

function returnToList(event: MouseEvent) {
  const previous = router.options.history.state.back
  if (typeof previous !== 'string' || router.resolve(previous).path !== to) return
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return

  event.preventDefault()
  router.back()
}
</script>

<template>
  <NuxtLink
    :to="to"
    class="back-link sticky z-2 mb-5 w-max min-h-11 flex items-center gap-2 px-2.5 text-sm font-medium no-underline"
    data-cuelume-hover="tick"
    data-cuelume-toggle="droplet"
    @click.capture="returnToList"
  >
    <i class="i-hugeicons:arrow-left-02" aria-hidden="true" />
    <span>{{ label }}</span>
  </NuxtLink>
</template>

<style scoped>
.back-link {
  inset-block-start: max(1rem, env(safe-area-inset-top));
  /* background-color: var(--site-background-base); */
  color: var(--post-muted);
}

@media (hover: hover) and (pointer: fine) {
  .back-link:hover {
    color: var(--post-heading);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

@media (min-width: 90rem) {
  .back-link {
    margin-block-end: -2.75rem;
    background-color: transparent;
    translate: calc(-100% - 1rem);
  }
}
</style>
