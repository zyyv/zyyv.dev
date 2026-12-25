<script setup lang="ts">
import { getSiteOrigin } from '@zyyv/ui/site'
import type { MomentImageAttachment } from '#shared/types/moment'
import { momentMediaUrl } from './momentMediaUrl'

const {
  attachment,
  layout,
  eager = false,
} = defineProps<{
  attachment: MomentImageAttachment
  layout: 'single' | 'carousel' | 'preview'
  eager?: boolean
}>()

const resources = computed(() => ({
  arthash: attachment.arthash,
  thumbnail: attachment.thumbnailUrl ?? momentMediaUrl(attachment.id),
  compressed:
    layout === 'preview' && attachment.photoId
      ? `${getSiteOrigin('photos', false)}/api/photo-assets/${encodeURIComponent(attachment.photoId)}/compressed`
      : undefined,
}))

const size = computed(() => {
  if (layout === 'carousel') return
  const { width, height } = attachment
  const ratio = width / height
  const maxHeight = layout === 'preview' ? '100cqh' : 'min(68svh, 35rem)'
  const maxWidth = layout === 'preview' ? '84rem' : `${width}px`
  return {
    aspectRatio: ratio,
    width: `min(${maxWidth}, calc(${maxHeight} * ${ratio}))`,
    maxWidth: '100%',
    height: 'auto',
  }
})
</script>

<template>
  <SuperImage
    :mode="resources.compressed ? 'compressed' : 'thumbnail'"
    :native="!attachment.photoId"
    :resources="resources"
    :arthash-config="attachment.arthashConfig"
    :width="attachment.width"
    :height="attachment.height"
    :style="size"
    :alt="attachment.alt"
    :object-fit="layout === 'carousel' ? 'cover' : 'contain'"
    :loading="eager ? 'eager' : 'lazy'"
    decoding="async"
  />
</template>
