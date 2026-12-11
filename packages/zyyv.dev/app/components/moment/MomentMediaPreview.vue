<script setup lang="ts">
import { getSiteOrigin } from '@zyyv/ui/site'
import { play } from 'cuelume'
import { animateMini, useReducedMotion } from 'motion-v'
import type { MomentAttachment } from '#shared/types/moment'
import { momentMediaUrl } from './momentMediaUrl'
import MomentVideoPlayer from './MomentVideoPlayer.vue'
import { useMomentVideoPlayback } from './useMomentVideoPlayback'

const { attachments, initialIndex, origin } = defineProps<{
  attachments: MomentAttachment[]
  initialIndex: number
  origin?: DOMRectReadOnly
}>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const stage = useTemplateRef<HTMLElement>('stage')
const reducedMotion = useReducedMotion()
const opening = shallowRef(Boolean(origin?.width && origin.height) && !reducedMotion.value)
const index = shallowRef(initialIndex)
const attachment = computed(() => attachments[index.value])
const photosOrigin = getSiteOrigin('photos', false)
const photoId = computed(() => attachment.value?.photoId)
const mediaSrc = computed(() => {
  if (!attachment.value) return
  if (photoId.value) {
    return `${photosOrigin}/api/photo-assets/${encodeURIComponent(photoId.value)}/compressed`
  }
  return momentMediaUrl(attachment.value.id)
})
const imageSrc = computed(
  () => (opening.value ? attachment.value?.thumbnailUrl : undefined) ?? mediaSrc.value,
)
const scrollLocked = useScrollLock(() => (import.meta.client ? document.body : null))
const { suspendFeed } = useMomentVideoPlayback()
let resumeFeed: (() => void) | undefined
let pressedBackdrop = false
let openAnimation: ReturnType<typeof animateMini> | undefined

onMounted(() => {
  dialog.value?.showModal()
  scrollLocked.value = true
  resumeFeed = suspendFeed()
  animateOpening()
})

onBeforeUnmount(finishOpening)
onUnmounted(() => resumeFeed?.())
watch(reducedMotion, (reduced) => {
  if (reduced) finishOpening()
})

function finishOpening() {
  openAnimation?.cancel()
  openAnimation = undefined
  opening.value = false
}

function animateOpening() {
  if (!opening.value || !origin || openAnimation) return

  const media = stage.value?.firstElementChild
  if (!(media instanceof HTMLElement)) return
  if (media instanceof HTMLImageElement && !media.naturalWidth) return
  const target = media.getBoundingClientRect()
  if (!target.width || !target.height) {
    finishOpening()
    return
  }

  const x = origin.left + origin.width / 2 - (target.left + target.width / 2)
  const y = origin.top + origin.height / 2 - (target.top + target.height / 2)
  const scale = Math.min(origin.width / target.width, origin.height / target.height, 1)
  const animation = animateMini(
    media,
    { transform: [`translate(${x}px, ${y}px) scale(${scale})`, 'none'] },
    { duration: 0.42, ease: [0.22, 0.61, 0.36, 1] },
  )
  openAnimation = animation

  function finish() {
    if (openAnimation === animation) finishOpening()
  }
  void animation.finished.then(finish, finish)
}

function close() {
  dialog.value?.close()
}

function isBackdrop(event: Event) {
  return event.target === dialog.value || event.target === stage.value
}

function markBackdropPress(event: PointerEvent) {
  pressedBackdrop = isBackdrop(event)
}

function dismissBackdrop(event: MouseEvent) {
  if (!pressedBackdrop || !isBackdrop(event)) return
  play('droplet')
  close()
}

function move(direction: -1 | 1) {
  const next = index.value + direction
  if (!attachments[next]) return
  finishOpening()
  index.value = next
  play('page')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="moment-preview"
    aria-label="Moment media preview"
    @pointerdown="markBackdropPress"
    @click="dismissBackdrop"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
    @cancel="play('droplet')"
    @close="emit('close')"
  >
    <div class="flex items-center justify-between gap-3">
      <a
        v-if="photoId"
        :href="`${photosOrigin}/?photo=${encodeURIComponent(photoId)}`"
        target="_blank"
        rel="noopener noreferrer"
        class="moment-preview__control"
        aria-label="Photo details"
        title="Photo details"
        data-cuelume-toggle="page"
        data-cuelume-hover="tick"
      >
        <i class="i-hugeicons:arrow-up-right-01" aria-hidden="true" />
      </a>
      <button
        type="button"
        class="moment-preview__control ml-auto"
        aria-label="Close preview"
        data-cuelume-toggle="droplet"
        data-cuelume-hover="tick"
        autofocus
        @click="close"
      >
        <i class="i-hugeicons:cancel-01" aria-hidden="true" />
      </button>
    </div>

    <div ref="stage" class="moment-preview__stage">
      <img
        v-if="attachment?.type === 'image'"
        :key="attachment.id"
        :src="imageSrc"
        :alt="attachment.alt"
        class="moment-preview__image"
        decoding="async"
        @load="animateOpening"
        @error="finishOpening"
      />
      <MomentVideoPlayer
        v-else-if="attachment && mediaSrc"
        :key="attachment.id"
        :src="mediaSrc"
        :poster="attachment.thumbnailUrl"
        :label="attachment.alt || `Video ${index + 1}`"
        preview
        @keydown.left.stop
        @keydown.right.stop
      />
    </div>

    <nav
      v-if="attachments.length > 1"
      class="flex items-center justify-center gap-3"
      aria-label="Attachments"
    >
      <button
        type="button"
        class="moment-preview__control"
        aria-label="Previous attachment"
        :aria-disabled="index === 0"
        @click="move(-1)"
      >
        <i class="i-hugeicons:arrow-left-01" aria-hidden="true" />
      </button>
      <span class="min-w-12 text-center text-sm tabular-nums" role="status">
        <span class="sr-only">Attachment </span>{{ index + 1 }} / {{ attachments.length }}
      </span>
      <button
        type="button"
        class="moment-preview__control"
        aria-label="Next attachment"
        :aria-disabled="index >= attachments.length - 1"
        @click="move(1)"
      >
        <i class="i-hugeicons:arrow-right-01" aria-hidden="true" />
      </button>
    </nav>
  </dialog>
</template>

<style scoped>
.moment-preview {
  position: fixed;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  block-size: 100dvh;
  max-inline-size: none;
  max-block-size: none;
  box-sizing: border-box;
  margin: 0;
  padding: max(0.75rem, env(safe-area-inset-top)) max(0.75rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
  overflow: hidden;
  border: 0;
  background: transparent;
  color: #f4f4f0;
}

.moment-preview[open] {
  display: grid;
  grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
  gap: 0.65rem;
}

.moment-preview::backdrop {
  background: rgb(12 12 12 / 94%);
}

.moment-preview__stage {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  min-inline-size: 0;
  min-block-size: 0;
}

.moment-preview__image {
  position: absolute;
  inset: 0;
  display: block;
  inline-size: auto;
  block-size: auto;
  max-inline-size: min(100%, 84rem);
  max-block-size: 100%;
  margin: auto;
  object-fit: contain;
}

.moment-preview__control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 2.75rem;
  min-block-size: 2.75rem;
  border: 0;
  border-radius: 0.5rem;
  background-color: rgb(255 255 255 / 9%);
  color: inherit;
}

.moment-preview__control[aria-disabled='true'] {
  opacity: 0.4;
  cursor: default;
}

@media (hover: hover) and (pointer: fine) {
  .moment-preview__control:not([aria-disabled='true']):hover {
    background-color: rgb(255 255 255 / 17%);
  }
}
</style>
