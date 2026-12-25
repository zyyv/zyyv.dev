<script setup lang="ts">
import { computed, onMounted } from 'vue'
import type { Codec } from 'arthash'
import {
  decodeArthashToSvg,
  ensureArthashReady,
  type ArthashSvgOptions,
} from '../../../super-image/arthash'

const props = defineProps<{
  arthash: string
  arthashCodec?: Codec
  arthashOptions?: Omit<ArthashSvgOptions, 'codec'>
  cover: boolean
}>()

const rendered = computed(() =>
  decodeArthashToSvg(props.arthash, {
    ...props.arthashOptions,
    codec: props.arthashCodec,
    cover: props.cover,
  }),
)

onMounted(() => {
  void ensureArthashReady()
})
</script>

<template>
  <span v-if="rendered" class="arthash-placeholder" v-html="rendered" />
</template>

<style scoped>
.arthash-placeholder,
.arthash-placeholder :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
