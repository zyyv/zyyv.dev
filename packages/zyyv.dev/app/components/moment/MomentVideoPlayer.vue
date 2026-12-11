<script lang="ts">
let controlsRequest: Promise<unknown> | undefined

function loadControls() {
  controlsRequest ??= Promise.all([
    import('media-chrome/media-control-bar'),
    import('media-chrome/media-play-button'),
    import('media-chrome/media-mute-button'),
    import('media-chrome/media-volume-range'),
    import('media-chrome/media-time-range'),
    import('media-chrome/media-time-display'),
    import('media-chrome/media-loading-indicator'),
  ]).then(() => import('media-chrome/media-controller'))
  return controlsRequest
}
</script>

<script setup lang="ts">
import { play } from 'cuelume'

const { preload = 'metadata' } = defineProps<{
  src: string
  poster?: string
  label: string
  preload?: 'none' | 'metadata'
  preview?: boolean
}>()
const emit = defineEmits<{ play: [event: Event] }>()
const video = useTemplateRef<HTMLVideoElement>('video')
const controlsReady = shallowRef(false)
const playing = shallowRef(false)

onMounted(async () => {
  try {
    await loadControls()
    controlsReady.value = true
  } catch {
    // Keep the themed play button if Media Chrome is unavailable.
  }
})

onBeforeUnmount(() => video.value?.pause())

function handlePlay(event: Event) {
  playing.value = true
  emit('play', event)
}

function togglePlayback() {
  const player = video.value
  if (!player) return
  if (player.paused) void player.play().catch(() => play('error'))
  else player.pause()
}
</script>

<template>
  <media-controller
    class="moment-video"
    :class="{ 'moment-video--preview': preview }"
    :gesturesdisabled.attr="controlsReady ? null : ''"
    autohide="2"
  >
    <video
      ref="video"
      slot="media"
      class="moment-video__media"
      :src="src"
      :poster="poster"
      :aria-label="label"
      :preload="preload"
      playsinline
      @play="handlePlay"
      @pause="playing = false"
      @ended="playing = false"
    />
    <template v-if="controlsReady">
      <media-loading-indicator slot="centered-chrome" />
      <media-control-bar class="moment-video__bar">
        <media-play-button data-cuelume-toggle="toggle" notooltip>
          <i slot="play" class="i-hugeicons:play" aria-hidden="true" />
          <i slot="pause" class="i-hugeicons:pause" aria-hidden="true" />
        </media-play-button>
        <media-mute-button data-cuelume-toggle="toggle" notooltip>
          <i slot="off" class="i-hugeicons:volume-off" aria-hidden="true" />
          <i slot="low" class="i-hugeicons:volume-low" aria-hidden="true" />
          <i slot="medium" class="i-hugeicons:volume-high" aria-hidden="true" />
          <i slot="high" class="i-hugeicons:volume-high" aria-hidden="true" />
        </media-mute-button>
        <media-volume-range class="moment-video__volume" />
        <media-time-display class="moment-video__time" showduration notoggle />
        <media-time-range class="moment-video__seek" />
      </media-control-bar>
    </template>
    <div v-else class="moment-video__bar moment-video__fallback">
      <button
        type="button"
        class="grid size-10 place-items-center border-0 bg-transparent text-inherit"
        :aria-label="playing ? 'Pause' : 'Play'"
        data-cuelume-toggle="toggle"
        @click="togglePlayback"
      >
        <i :class="playing ? 'i-hugeicons:pause' : 'i-hugeicons:play'" aria-hidden="true" />
      </button>
    </div>
  </media-controller>
</template>

<style scoped>
.moment-video {
  position: relative;
  display: block;
  inline-size: 100%;
  container-type: inline-size;
  background-color: #111;
  color: #f4f4f0;
  --media-primary-color: #f4f4f0;
  --media-control-height: 1.15rem;
  --media-control-padding: 0.65rem 0.45rem;
  --media-button-padding: 0.65rem;
  --media-control-background: transparent;
  --media-control-hover-background: transparent;
  --media-range-track-background: rgb(255 255 255 / 28%);
  --media-range-track-height: 0.25rem;
  --media-range-track-border-radius: 999px;
  --media-range-thumb-width: 0.65rem;
  --media-range-thumb-height: 0.65rem;
}

.moment-video__media {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  max-block-size: min(68svh, 35rem);
  aspect-ratio: auto 16 / 9;
  object-fit: contain;
}

.moment-video--preview {
  inline-size: min(100%, 76rem);
  block-size: 100%;
}

.moment-video:fullscreen {
  inline-size: 100%;
  block-size: 100%;
}

.moment-video--preview .moment-video__media,
.moment-video:fullscreen .moment-video__media {
  max-block-size: none;
}

.moment-video__bar {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 1.75rem 0.4rem 0.25rem;
  background: linear-gradient(transparent, rgb(8 8 8 / 90%));
}

.moment-video__bar i {
  display: block;
  font-size: 1.05rem;
}

.moment-video--preview .moment-video__bar {
  gap: 0.875rem;
  gap: clamp(0.875rem, 3cqi, 1.25rem);
}

.moment-video__fallback {
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
}

.moment-video__time {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.moment-video__seek {
  flex: 1 1 auto;
  min-inline-size: 0;
}

.moment-video__volume {
  flex: 0 0 4.5rem;
  inline-size: 4.5rem;
}

@container (max-width: 30rem) {
  .moment-video__volume {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .moment-video {
    --media-control-transition-in: none;
    --media-control-transition-out: none;
  }
}
</style>
