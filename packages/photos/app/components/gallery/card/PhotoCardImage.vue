<script setup lang="ts">
import type { Photo } from '#shared/types/photos'
import { getPhotoDownloadUrl } from '~/utils/photoDownload'

interface Props {
  photo: Photo
  loading: 'eager' | 'lazy'
}

const props = defineProps<Props>()
</script>

<template>
  <SuperImage
    mode="thumbnail"
    :progressive="false"
    :resources="{
      arthash: props.photo.arthash,
      thumbnail: props.photo.thumbnail,
    }"
    :arthash-config="props.photo.arthashConfig"
    class="photo-card-media__visual"
    :alt="props.photo.filename"
    :loading="props.loading"
    :fetchpriority="props.loading === 'eager' ? 'high' : 'auto'"
    :width="props.photo.width"
    :height="props.photo.height"
    :aspect-ratio="props.photo.width / props.photo.height"
  >
    <template #overlay>
      <SuperImageParallax
        :key="props.photo.id"
        :src="getPhotoDownloadUrl(props.photo.id, 'thumbnail')"
        release-on-leave
      />
    </template>
  </SuperImage>
</template>
