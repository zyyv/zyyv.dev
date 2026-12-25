<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import type { Codec } from '../../../super-image/arthash'
import { decodeArthashToImageData, supportsArthashSvg } from '../../../super-image/arthash'
import ArthashPlaceholder from './ArthashPlaceholder.vue'
import type { SuperImageArthashOptions } from '../../../super-image/types'

const props = defineProps<{
  arthash: string
  arthashCodec?: Codec
  arthashOptions?: SuperImageArthashOptions
  cover: boolean
}>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const bitmap = shallowRef<ImageData | null>(null)
const isBitmap = computed(() => !supportsArthashSvg(props.arthashCodec))

const svgOptions = computed(() => {
  const { aa: _aa, pixelSmooth: _pixelSmooth, ...options } = props.arthashOptions ?? {}
  return options
})

watch(
  [() => props.arthash, () => props.arthashCodec, () => props.arthashOptions],
  async ([hash, codec, options], _, onCleanup) => {
    bitmap.value = null
    if (!import.meta.client || !isBitmap.value) return
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    const { blur: _blur, ...renderOptions } = options ?? {}
    const data = await decodeArthashToImageData(hash, { ...renderOptions, codec })
    if (!cancelled) bitmap.value = data
  },
  { immediate: true, deep: true },
)

watch(
  [canvas, bitmap],
  ([target, data]) => {
    if (!target || !data) return
    target.width = data.width
    target.height = data.height
    target.getContext('2d')?.putImageData(data, 0, 0)
  },
  { flush: 'post' },
)
</script>

<template>
  <ArthashPlaceholder
    v-if="!isBitmap"
    :arthash="props.arthash"
    :arthash-codec="props.arthashCodec"
    :arthash-options="svgOptions"
    :cover="props.cover"
  />
  <canvas
    v-else-if="bitmap"
    ref="canvas"
    class="block size-full"
    :style="{ objectFit: props.cover ? 'cover' : 'fill' }"
  />
</template>
