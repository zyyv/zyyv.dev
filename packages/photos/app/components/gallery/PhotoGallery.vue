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
    <SiteLoading
      class="flex-1"
      :active="!allPhotos.length && loading"
      variant="photos"
      label="Loading photos…"
    >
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

      <!-- 瀑布流容器 -->
      <div
        v-else
        class="photos-scroll h-full overflow-x-hidden overflow-y-auto"
        :class="{ 'h-auto! overflow-visible!': pageScroll }"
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
        <SiteLoading
          :active="loading && allPhotos.length > 0"
          :class="{ 'photos-pagination--busy': loading }"
          class="photos-pagination"
          label="Loading more photos…"
        >
          <!-- 没有更多数据提示 -->
          <div
            v-if="!pageScroll && !hasMore && totalPhotos > 0"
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
        </SiteLoading>
      </div>
    </SiteLoading>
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

.photos-pagination :deep(.site-loading__caption) {
  justify-content: center;
  padding-block: 1.5rem;
}

.photos-pagination--busy {
  min-height: 4rem;
}
</style>
