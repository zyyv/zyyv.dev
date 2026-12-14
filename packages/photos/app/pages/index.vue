<script setup lang="ts">
import { onBeforeRouteLeave } from 'vue-router'
import { play } from 'cuelume'
import type { Photo } from '#shared/types/photos'
import type { Component } from 'vue'
import type { PhotosViewMode } from '~/composables/gallery/usePhotosViewMode'
import MotionRevealGroup from '~/components/ui/MotionRevealGroup.vue'
import PhotoDetail from '~/components/detail/PhotoDetail.vue'
import PhotoGallery from '~/components/gallery/PhotoGallery.vue'

definePageMeta({ glassHeader: true })

const route = useRoute()
const router = useRouter()
const photosPageRef = useTemplateRef<HTMLElement>('photosPage')
const { data: photoResponse, status, error, refresh } = usePublicPhotos({ lazy: true })

async function retryPhotos() {
  await refresh()
  play(error.value ? 'error' : 'success')
}

const photos = computed(() => photoResponse.value.photos)
const currentPhoto = shallowRef<Photo | null>(null)
const syncingPhotoQuery = shallowRef(false)
const showPreview = computed(() => currentPhoto.value !== null)
const sharedPhotoId = computed(() =>
  typeof route.query.photo === 'string' ? route.query.photo : null,
)
const currentIndex = computed(() => {
  if (!currentPhoto.value) return -1
  return photos.value.findIndex((photo) => photo.id === currentPhoto.value?.id)
})

const { mode, isTransitioning } = usePhotosViewMode()
const viewLoaders = {
  map: () => import('~/components/map/PhotoMap.vue'),
  ripplable: () => import('~/components/ripplable/RipplablePhotos.vue'),
}
type AsyncPhotoView = keyof typeof viewLoaders
const views = shallowReactive<Partial<Record<AsyncPhotoView, Component>>>({})
const viewErrors = shallowReactive<Partial<Record<AsyncPhotoView, boolean>>>({})
const mounted = shallowRef(false)
const photosPending = computed(
  () => !photos.value.length && (status.value === 'idle' || status.value === 'pending'),
)
const photosFailed = computed(() => !photos.value.length && status.value === 'error')
const viewFailed = computed(() => mode.value !== 'waterfall' && viewErrors[mode.value])
const viewPending = computed(
  () => mode.value !== 'waterfall' && !views[mode.value] && !viewFailed.value,
)

async function loadView(view: PhotosViewMode) {
  if (view === 'waterfall' || views[view]) return

  viewErrors[view] = false
  try {
    views[view] = (await viewLoaders[view]()).default
  } catch {
    viewErrors[view] = true
  }
}

watch([mode, mounted], ([view, ready]) => {
  if (ready) void loadView(view)
})

const {
  isTransitioning: isPhotoTransitioning,
  openPhoto,
  closePhoto,
} = usePhotoDialogViewTransition({ sourceRoot: photosPageRef })

async function syncPhotoQuery(photoId: string | null) {
  const currentPhotoQuery = typeof route.query.photo === 'string' ? route.query.photo : null
  if (!import.meta.client || currentPhotoQuery === photoId) return

  syncingPhotoQuery.value = true
  try {
    await router.replace({
      query: {
        ...route.query,
        photo: photoId ?? undefined,
      },
    })
  } finally {
    await nextTick()
    syncingPhotoQuery.value = false
  }
}

async function openPreview(photo: Photo, source: HTMLElement | null = null) {
  await openPhoto(source, () => {
    currentPhoto.value = photo
  })
  await syncPhotoQuery(photo.id)
}

async function closePreview() {
  if (!currentPhoto.value) return
  await closePhoto(currentPhoto.value.id, () => {
    currentPhoto.value = null
  })
  await syncPhotoQuery(null)
}

onBeforeRouteLeave(() => {
  if (!showPreview.value) return

  void closePreview()
  return false
})

function showPrevPhoto() {
  const photo = photos.value[currentIndex.value - 1]
  if (photo) void openPreview(photo)
}

function showNextPhoto() {
  const photo = photos.value[currentIndex.value + 1]
  if (photo) void openPreview(photo)
}

function openSharedPhoto(photoId: string | null) {
  if (!photoId) return
  if (currentPhoto.value?.id === photoId) return
  const photo = photos.value.find((item) => item.id === photoId)
  if (photo) void openPreview(photo)
}

watch([sharedPhotoId, photos], ([photoId]) => {
  if (syncingPhotoQuery.value) return
  openSharedPhoto(photoId)
})

onMounted(() => {
  mounted.value = true
  openSharedPhoto(sharedPhotoId.value)
})

watch(
  showPreview,
  (visible) => {
    if (import.meta.client) document.body.style.overflow = visible ? 'hidden' : ''
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (import.meta.client) document.body.style.overflow = ''
})

const siteUrl = useRuntimeConfig().public.siteUrl
const pageUrl = computed(() => {
  const photoId = sharedPhotoId.value
  return photoId ? `${siteUrl}/?photo=${encodeURIComponent(photoId)}` : `${siteUrl}/`
})
// Previews are downscaled client-side before upload; mirror those bounds so
// social cards get the real pixel size of the shared file.
const COMPRESSED_MAX_WIDTH = 2560
const THUMBNAIL_MAX_WIDTH = 600

function getPreviewSize(photo: Photo, variant: 'compressed' | 'thumbnail') {
  const maxWidth = variant === 'compressed' ? COMPRESSED_MAX_WIDTH : THUMBNAIL_MAX_WIDTH
  const scale = Math.min(1, maxWidth / Math.max(1, photo.width))
  return {
    width: Math.max(1, Math.round(photo.width * scale)),
    height: Math.max(1, Math.round(photo.height * scale)),
  }
}

// Shared links preview the opened photo; the bare gallery falls back to the newest one.
const shareImage = computed(() => {
  const target = currentPhoto.value ?? photos.value[0]
  if (!target) return { url: `${siteUrl}/avatar.webp`, width: 1000, height: 1000 }
  const variant = target.mediaType === 'image' ? 'compressed' : 'thumbnail'
  return { url: target[variant], ...getPreviewSize(target, variant) }
})

useSeoMeta({
  title: 'Photos - Chris',
  description: 'Chris的摄影作品集',
  ogType: 'website',
  ogTitle: 'Photos - Chris',
  ogDescription: 'Chris的摄影作品集',
  ogImage: () => shareImage.value.url,
  ogImageWidth: () => shareImage.value.width,
  ogImageHeight: () => shareImage.value.height,
  ogUrl: pageUrl,
})

useHead(() => ({
  link: [
    { rel: 'canonical', href: pageUrl.value },
    ...(mode.value === 'waterfall' && !sharedPhotoId.value && photos.value[0]
      ? [
          {
            rel: 'preload' as const,
            as: 'image' as const,
            href: photos.value[0].thumbnail,
            fetchpriority: 'high' as const,
          },
        ]
      : []),
  ],
}))
</script>

<template>
  <div ref="photosPage" class="photos-page">
    <SiteLoading
      class="h-full"
      variant="photos"
      :active="photosPending || (!photosFailed && viewPending)"
      :label="photosPending ? 'Loading photos…' : 'Loading photo view…'"
    >
      <MotionRevealGroup
        v-if="photosFailed || viewFailed"
        as="div"
        class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center select-none"
      >
        <p data-motion-reveal role="alert">
          {{ photosFailed ? 'Photos could not be loaded.' : 'The photo view could not be loaded.' }}
        </p>
        <button
          type="button"
          class="underline"
          data-motion-reveal
          @click="photosFailed ? retryPhotos() : loadView(mode)"
        >
          Try again
        </button>
      </MotionRevealGroup>
      <Transition
        v-else
        name="photos-view"
        :mode="isTransitioning ? undefined : 'out-in'"
        :css="!isTransitioning"
      >
        <PhotoGallery
          v-if="mode === 'waterfall'"
          key="waterfall"
          :photos="photos"
          @open="openPreview"
        />
        <component
          :is="views.map"
          v-else-if="mode === 'map'"
          key="map"
          :photos="photos"
          @open="openPreview"
        />
        <component
          :is="views.ripplable"
          v-else
          key="ripplable"
          :photos="photos"
          :preview-visible="showPreview"
          :focused-photo="currentPhoto"
          @open="openPreview"
        />
      </Transition>
    </SiteLoading>

    <PhotoDetail
      :photo="currentPhoto"
      :photos="photos"
      :visible="showPreview"
      :transitioning="isPhotoTransitioning"
      @close="closePreview"
      @prev="showPrevPhoto"
      @next="showNextPhoto"
      @select="openPreview"
    />
  </div>
</template>

<style scoped>
.photos-page {
  width: 100%;
  height: 100vh;
  height: 100dvh;
  margin-block-start: calc(-1 * var(--site-header-height));
  overflow: hidden;
  contain: layout;
}

.photos-view-enter-active,
.photos-view-leave-active {
  transition:
    opacity 220ms ease,
    transform 360ms cubic-bezier(0.16, 1, 0.3, 1);
}

.photos-view-enter-from {
  opacity: 0;
  transform: translateY(0.75rem) scale(0.992);
}

.photos-view-leave-to {
  opacity: 0;
  transform: translateY(-0.45rem) scale(0.996);
}

@media (prefers-reduced-motion: reduce) {
  .photos-view-enter-active,
  .photos-view-leave-active {
    transition-duration: 1ms;
  }
}
</style>
