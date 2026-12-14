<script lang="ts" setup>
import type { Photo } from '#shared/types/photos'
import { VirtualWaterfall } from '@lhlyu/vue-virtual-waterfall'
import MotionRevealGroup from '~/components/ui/MotionRevealGroup.vue'
import PhotoCard from './card/PhotoCard.vue'
import PhotoEmptyState from './PhotoEmptyState.vue'

const props = withDefaults(
  defineProps<{
    photos?: Photo[]
    pageScroll?: boolean
  }>(),
  {
    photos: () => [],
    pageScroll: false,
  },
)
const emit = defineEmits<{
  open: [photo: Photo, source: HTMLElement]
}>()

const {
  loading,
  error,
  allPhotos,
  hasMore,
  totalPhotos,
  isEmpty,
  handleScroll,
  calcItemHeight,
  refreshPhotos,
} = usePhotos(() => props.photos)

function openPreview(photo: Photo, source: HTMLElement) {
  emit('open', photo, source)
}
</script>

<template>
  <div class="photos-gallery flex h-full min-h-0 w-full flex-col" :class="{ 'h-auto': pageScroll }">
    <!-- 错误状态 -->
    <MotionRevealGroup
      v-if="error"
      as="div"
      class="flex flex-col justify-center items-center h-64 p-4"
    >
      <div class="text-red-500 text-lg mb-4" data-motion-reveal>
        {{ error }}
      </div>
      <button
        class="px-4 py-2 bg-blue-500 text-white rounded @hover:bg-blue-600 transition-colors"
        data-motion-reveal
        @click="refreshPhotos"
      >
        Reload
      </button>
    </MotionRevealGroup>

    <!-- 初始加载状态 -->
    <div v-else-if="!allPhotos.length && loading" class="flex justify-center items-center h-64">
      <div class="text-lg select-none">Loading photos...</div>
    </div>

    <!-- 瀑布流容器 -->
    <div
      v-else
      class="photos-scroll flex-1 overflow-x-hidden overflow-y-auto"
      :class="{ 'flex-none! overflow-visible!': pageScroll }"
      @scroll="pageScroll ? undefined : handleScroll($event)"
    >
      <VirtualWaterfall
        class="photos-waterfall"
        :items="allPhotos"
        :calc-item-height="calcItemHeight"
        :gap="4"
        :padding="0"
        :item-min-width="300"
        :min-column-count="2"
        :max-column-count="6"
        :virtual="!pageScroll"
        row-key="id"
      >
        <template #default="{ item }">
          <PhotoCard
            :photo="item"
            :loading="item.id === allPhotos[0]?.id ? 'eager' : 'lazy'"
            @open="openPreview"
          />
        </template>
      </VirtualWaterfall>

      <!-- 加载更多指示器 -->
      <div v-if="loading" class="flex justify-center items-center py-8">
        <div class="flex items-center gap-2 text-gray-500">
          <div
            class="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"
          />
          <span class="select-none">Loading...</span>
        </div>
      </div>

      <!-- 没有更多数据提示 -->
      <div
        v-else-if="!pageScroll && !hasMore && totalPhotos > 0"
        class="flex justify-center items-center py-8"
      >
        <div class="text-basecolor text-op-50 text-sm select-none">
          All {{ totalPhotos }} photos are displayed
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else-if="isEmpty" class="flex justify-center items-center py-16">
        <PhotoEmptyState />
      </div>
    </div>
  </div>
</template>

<style scoped>
.photos-scroll {
  scroll-padding-block-start: var(--site-header-height);
}

.photos-waterfall {
  /* The library measures the full box and rounds each of up to six columns up. */
  margin-inline: 6px;
}
</style>
