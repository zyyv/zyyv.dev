<script setup lang="ts">
import type { Moment } from '#shared/types/moment'
import MomentCard from '~/components/moment/MomentCard.vue'
import PostComments from '~/components/posts/PostComments.vue'
import '~/styles/prose.css'

definePageMeta({
  key: (route) => route.path,
})

useMomentClock()
const route = useRoute()
const id = String(route.params.id)
const path = `/moments/${encodeURIComponent(id)}`
const selected = useState<Moment | null>('selected-moment', () => null)
const initial = import.meta.client && selected.value?.id === id ? selected.value : null
const { data, error, status } = await useLazyFetch<Moment>(
  `/api/moments/${encodeURIComponent(id)}`,
  { deep: false },
)
const moment = computed(() => data.value ?? initial)
if (import.meta.server && error.value) throw createError(error.value)
if (import.meta.server && !moment.value)
  throw createError({ statusCode: 404, message: 'Moment not found' })
watch(error, (failure) => {
  if (failure && (!moment.value || failure.statusCode === 404)) showError(failure)
})

useSeoMeta({
  title: 'Moments by Chris',
  description: () =>
    Array.from(moment.value?.body || 'A moment shared by Chris.')
      .slice(0, 160)
      .join(''),
})
useHead({ link: [{ rel: 'canonical', href: `https://zyyv.dev${path}` }] })
</script>

<template>
  <div class="moment-page interior-shell max-w-152 pt-16 sm:pt-24">
    <Back to="/moments" label="Back" />
    <h1 class="sr-only">Moments</h1>
    <SiteLoading
      :active="!moment && (status === 'idle' || status === 'pending')"
      variant="moments"
      label="Loading moment…"
    >
      <template v-if="moment">
        <MomentCard :moment="moment" detail />
        <div id="comments" class="scroll-mt-24">
          <PostComments :key="path" :path="path" language="en" hide-header />
        </div>
      </template>
    </SiteLoading>
  </div>
</template>
