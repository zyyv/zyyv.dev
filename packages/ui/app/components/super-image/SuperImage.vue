<script setup lang="ts">
import { animateMini, useReducedMotion } from 'motion-v'
import { computed, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import SuperImageArthash from './SuperImageArthash.vue'
import { useSuperImage } from '../../../super-image/useSuperImage'
import type { SuperImageMode, SuperImageProps } from '../../../super-image/types'
import { createArthashCodec, getArthashRenderOptions } from '../../../super-image/arthash'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SuperImageProps>(), {
  resources: () => ({}),
  loading: 'lazy',
  alt: '',
  progressive: true,
  native: false,
  objectFit: 'cover',
})

const effectiveArthashCodec = computed(
  () =>
    props.arthashCodec ??
    (props.arthashConfig ? createArthashCodec(props.arthashConfig) : undefined),
)
const effectiveArthashOptions = computed(
  () =>
    props.arthashOptions ??
    (props.arthashConfig ? getArthashRenderOptions(props.arthashConfig) : undefined),
)

const mode = defineModel<SuperImageMode>('mode', { default: 'arthash' })
const emit = defineEmits<{
  load: [mode: SuperImageMode, source: string]
  error: [mode: SuperImageMode, source: string]
  'active-mode': [mode: SuperImageMode]
}>()

const container = useTemplateRef<HTMLElement>('container')
const resources = computed(() => props.resources)
const imageStyle = computed(() => ({
  objectFit: props.objectFit,
  objectPosition: props.objectPosition,
}))

const image = useSuperImage(resources, mode, {
  element: container,
  loading: () => props.loading,
  progressive: () => props.progressive,
  native: () => props.native,
  fetchPriority: () => props.fetchpriority,
})
const {
  activeMode,
  activeSource,
  hasImageResource,
  hasVisibleAsset,
  isResourceCached,
  resourceVersion,
  fallbackAfterError,
} = image

type ImageMode = Exclude<SuperImageMode, 'arthash'>

interface VisualAsset {
  mode: ImageMode
  source: string
}

interface RenderedAsset {
  asset: VisualAsset
  role: 'current' | 'incoming'
}

const VISUAL_FADE_MS = 260
const visibleAsset = shallowRef<VisualAsset | null>(null)
const incomingAsset = shallowRef<VisualAsset | null>(null)
const incomingReady = shallowRef(false)
const visibleAssetVisible = shallowRef(false)
let visualTransitionId = 0
let visualTransitionTimer: ReturnType<typeof setTimeout> | undefined
let syncedResourceVersion = 0

const targetAsset = computed<VisualAsset | null>(() => {
  if (!hasVisibleAsset.value || !activeSource.value) return null
  return {
    mode: activeMode.value as ImageMode,
    source: activeSource.value,
  }
})
const hasRenderedImage = computed(() =>
  Boolean((visibleAsset.value && visibleAssetVisible.value) || incomingReady.value),
)
const placeholder = useTemplateRef<HTMLElement>('placeholder')
const reducedMotion = useReducedMotion()
const revealedSource = shallowRef<string>()
const keepVisibleAssetDuringResourceChange = computed(
  () =>
    mode.value !== 'arthash' &&
    hasImageResource.value &&
    Boolean(visibleAsset.value) &&
    !targetAsset.value,
)
const transitionAssetSource = computed(() => {
  if (!props.viewTransitionName) return null
  if (visibleAsset.value && visibleAssetVisible.value) return visibleAsset.value.source
  return incomingAsset.value?.source ?? visibleAsset.value?.source ?? null
})
const viewTransitionStyle = computed(() =>
  props.viewTransitionName ? { viewTransitionName: props.viewTransitionName } : undefined,
)
const renderedAssets = computed<RenderedAsset[]>(() => {
  const current = visibleAsset.value
  const incoming = incomingAsset.value
  const assets: RenderedAsset[] = []

  if (current) assets.push({ asset: current, role: 'current' })
  if (incoming && incoming.source !== current?.source) {
    assets.push({ asset: incoming, role: 'incoming' })
  }
  return assets
})

function clearVisualTransition() {
  if (!visualTransitionTimer) return
  clearTimeout(visualTransitionTimer)
  visualTransitionTimer = undefined
}

function removeCurrentAssetAfterFade(transitionId: number) {
  clearVisualTransition()
  visualTransitionTimer = setTimeout(() => {
    visualTransitionTimer = undefined
    if (visualTransitionId !== transitionId || targetAsset.value) return
    visibleAsset.value = null
    visibleAssetVisible.value = false
  }, VISUAL_FADE_MS)
}

function commitIncomingAsset(asset: VisualAsset, transitionId: number) {
  clearVisualTransition()
  visualTransitionTimer = setTimeout(() => {
    visualTransitionTimer = undefined
    if (
      visualTransitionId !== transitionId ||
      incomingAsset.value?.source !== asset.source ||
      !incomingReady.value
    ) {
      return
    }

    visibleAsset.value = asset
    visibleAssetVisible.value = true
    incomingAsset.value = null
    incomingReady.value = false
  }, VISUAL_FADE_MS)
}

function queueIncomingFade(asset: VisualAsset) {
  const transitionId = ++visualTransitionId
  void nextTick(() => {
    requestAnimationFrame(() => {
      if (
        visualTransitionId !== transitionId ||
        incomingAsset.value?.source !== asset.source ||
        !incomingReady.value
      ) {
        return
      }

      // Keep the previous layer mounted while the decoded target fades in.
      visibleAssetVisible.value = false
      commitIncomingAsset(asset, transitionId)
    })
  })
}

function syncVisualAsset(target: VisualAsset | null, nextResourceVersion: number) {
  const resourcesChanged = syncedResourceVersion !== nextResourceVersion
  syncedResourceVersion = nextResourceVersion
  visualTransitionId += 1
  clearVisualTransition()

  if (!target) {
    if (resourcesChanged && keepVisibleAssetDuringResourceChange.value) {
      incomingAsset.value = null
      incomingReady.value = false
      return
    }

    incomingAsset.value = null
    incomingReady.value = false
    if (!visibleAsset.value) {
      visibleAssetVisible.value = false
      return
    }

    visibleAssetVisible.value = false
    removeCurrentAssetAfterFade(visualTransitionId)
    return
  }

  if (!visibleAsset.value) {
    visibleAsset.value = target
    visibleAssetVisible.value = !placeholder.value && isResourceCached(target.source)
    incomingAsset.value = null
    incomingReady.value = false
    return
  }

  if (visibleAsset.value?.source === target.source) {
    incomingAsset.value = null
    incomingReady.value = false
    visibleAsset.value = target
    visibleAssetVisible.value ||= isResourceCached(target.source)
    return
  }

  if (incomingAsset.value?.source === target.source) {
    incomingAsset.value = target
    return
  }

  // A fast second switch must restore the old layer before replacing the
  // pending target; otherwise both layers can be transparent for one frame.
  if (visibleAsset.value && !visibleAssetVisible.value && incomingReady.value) {
    visibleAssetVisible.value = true
  }
  incomingAsset.value = target
  incomingReady.value = false
}

async function handleImageLoad(rendered: RenderedAsset, event: Event) {
  // Native sources skip the preloader's decode step. Keep the placeholder
  // intact until this exact image is ready to paint.
  if (props.native) {
    const element = event.currentTarget as HTMLImageElement
    const version = resourceVersion.value
    await element.decode().catch(() => undefined)
    if (version !== resourceVersion.value || !container.value?.contains(element)) return
    if (!element.complete || !element.naturalWidth) return handleImageError(rendered)
  }

  // Only the placeholder fades on the first reveal. Later image upgrades
  // still crossfade, including when a thumbnail wins the initial race.
  revealedSource.value =
    placeholder.value?.firstElementChild && !hasRenderedImage.value
      ? rendered.asset.source
      : undefined
  image.markNativeImageLoaded(rendered.asset.source)
  emit('load', rendered.asset.mode, rendered.asset.source)

  if (rendered.role === 'current') {
    if (visibleAsset.value?.source === rendered.asset.source) {
      visibleAssetVisible.value = true
    }
    return
  }
  if (incomingAsset.value?.source !== rendered.asset.source) return

  incomingReady.value = true
  queueIncomingFade(rendered.asset)
}

function handleImageError(rendered: RenderedAsset) {
  image.markNativeImageError(rendered.asset.source)
  emit('error', rendered.asset.mode, rendered.asset.source)

  if (rendered.role === 'current') {
    if (visibleAsset.value?.source === rendered.asset.source) {
      visualTransitionId += 1
      clearVisualTransition()
      visibleAsset.value = null
      visibleAssetVisible.value = false
    }

    if (activeSource.value === rendered.asset.source) void fallbackAfterError(rendered.asset.source)
    return
  }
  if (incomingAsset.value?.source !== rendered.asset.source) return

  visualTransitionId += 1
  clearVisualTransition()
  incomingAsset.value = null
  incomingReady.value = false
}

watch(
  [targetAsset, resourceVersion],
  ([target, nextResourceVersion]) => {
    syncVisualAsset(target, nextResourceVersion)
  },
  { immediate: true },
)
watch(activeMode, (nextMode) => emit('active-mode', nextMode), { immediate: true })

// The decoded image stays opaque underneath until every shape has faded.
let finishReveal: (() => void) | undefined
function revealImage(element: Element, done: () => void) {
  finishReveal?.()
  if (reducedMotion.value || !element.firstElementChild || !element.animate) {
    done()
    return
  }

  // ArtHash paints a full-size background path first, even inside a blur
  // group. Fade it immediately and scatter only the detail shapes.
  const shapes = element.querySelectorAll('svg :is(path, rect, circle, polygon)')
  const animation = animateMini(
    shapes.length ? shapes : element,
    { opacity: [1, 0] },
    {
      duration: 0.46,
      delay: (index) => (index === 0 ? 0 : Math.random() * 0.64),
      ease: [0.32, 0, 0.2, 1],
    },
  )
  function finish() {
    if (finishReveal !== finish) return
    finishReveal = undefined
    done()
    animation.cancel()
  }
  finishReveal = finish
  void animation.finished.then(finish, finish)
}

watch(
  [reducedMotion, resourceVersion, hasRenderedImage],
  ([reduce, version, rendered], [, previous]) => {
    if (reduce || version !== previous || !rendered) finishReveal?.()
  },
)

onBeforeUnmount(() => {
  finishReveal?.()
  visualTransitionId += 1
  clearVisualTransition()
})
</script>

<template>
  <span
    ref="container"
    class="super-image"
    :class="{ 'super-image--loading': !hasRenderedImage }"
    :style="[{ aspectRatio: props.aspectRatio }, $attrs.style]"
    v-bind="$attrs"
  >
    <Transition :css="false" @leave="revealImage">
      <span
        v-if="resources.arthash && !hasRenderedImage"
        ref="placeholder"
        class="super-image__arthash"
        :style="props.assetStyle"
        aria-hidden="true"
      >
        <SuperImageArthash
          :arthash="resources.arthash"
          :arthash-codec="effectiveArthashCodec"
          :arthash-options="effectiveArthashOptions"
          :cover="props.objectFit === 'cover'"
        />
      </span>
    </Transition>

    <span class="super-image__asset-stack">
      <img
        v-for="rendered in renderedAssets"
        :key="rendered.asset.source"
        class="super-image__image"
        :class="{
          'super-image__image--current': rendered.role === 'current',
          'super-image__image--incoming': rendered.role === 'incoming',
          'super-image__image--revealed': rendered.asset.source === revealedSource,
          'is-visible': rendered.role === 'current' ? visibleAssetVisible : incomingReady,
        }"
        :src="rendered.asset.source"
        :srcset="props.srcset"
        :sizes="props.sizes"
        :alt="props.alt"
        :aria-hidden="rendered.role === 'incoming' ? true : undefined"
        :loading="props.loading"
        :width="props.width"
        :height="props.height"
        :decoding="props.decoding"
        :draggable="props.draggable"
        :fetchpriority="props.fetchpriority"
        :style="[
          imageStyle,
          props.assetStyle,
          transitionAssetSource === rendered.asset.source ? viewTransitionStyle : undefined,
        ]"
        @load="handleImageLoad(rendered, $event)"
        @error="handleImageError(rendered)"
      />
      <span
        v-if="
          $slots.overlay &&
          visibleAssetVisible &&
          visibleAsset &&
          visibleAsset.mode === mode &&
          visibleAsset.source === activeSource &&
          !incomingAsset
        "
        class="super-image__image is-visible"
        :style="[imageStyle, props.assetStyle]"
        aria-hidden="true"
      >
        <slot name="overlay" />
      </span>
    </span>
  </span>
</template>

<style scoped>
.super-image {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  isolation: isolate;
}

.super-image__arthash {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  margin: auto;
  contain: paint;
  pointer-events: none;
}

.super-image__asset-stack {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

.super-image__image {
  position: absolute;
  inset: 0;
  display: block;
  max-width: 100%;
  max-height: 100%;
  margin: auto;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 260ms ease;
}

.super-image__image--current {
  z-index: 0;
}

.super-image__image--incoming {
  z-index: 1;
}

.super-image__image.is-visible {
  opacity: 1;
}

.super-image__image--revealed.is-visible {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .super-image__image {
    transition-duration: 1ms;
  }
}
</style>
