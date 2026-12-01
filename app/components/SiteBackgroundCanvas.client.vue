<script setup lang="ts">
const emit = defineEmits<{ ready: [value: boolean] }>()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const colorMode = useColorMode()
const isDark = computed(() => colorMode.state.value === 'dark')
const { isReady, isUnavailable } = useVgpuBackground(canvas, isDark)
watch(isReady, (ready) => emit('ready', ready))
</script>

<template>
  <canvas v-if="!isUnavailable" ref="canvas" />
</template>
