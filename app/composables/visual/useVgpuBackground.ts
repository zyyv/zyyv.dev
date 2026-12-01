import type { Ref } from 'vue'
import type { Effect, FrameLoopHandle, Gpu, Surface, Texture } from 'vgpu'
import type { BackgroundPhotoSource } from './useBackgroundPhotos'
import { clock, effect, frame, frameLoop, init, sampler, surface } from 'vgpu'
import homeBackground from '~/assets/shaders/home-background.wgsl'

export function useVgpuBackground(
  canvas: Readonly<Ref<HTMLCanvasElement | null>>,
  isDark: Ref<boolean>,
  photoSources: Readonly<Ref<readonly BackgroundPhotoSource[]>>,
) {
  const isReady = shallowRef(false)
  const isUnavailable = shallowRef(false)

  let gpu: Gpu | undefined
  let canvasSurface: Surface | undefined
  let background: Effect | undefined
  let loop: FrameLoopHandle | undefined
  let unsubscribeResize: (() => void) | undefined
  let reducedMotion: MediaQueryList | undefined
  let placeholderTexture: Texture | undefined
  let photoTextures: Texture[] = []
  let photoLoadVersion = 0
  let disposed = false
  let pointerX = 0
  let pointerY = 0
  let targetPointerX = 0
  let targetPointerY = 0

  function updateTheme() {
    background?.set({ params: { darkMode: isDark.value ? 1 : 0 } })
    if (!loop && gpu && canvasSurface && background) {
      frame(gpu, (currentFrame) => currentFrame.pass(canvasSurface!, background!))
    }
  }

  function renderStatic() {
    if (!gpu || !canvasSurface || !background) return
    background.set({
      params: {
        time: 0.8,
        pointer: [0, 0],
      },
    })
    frame(gpu, (currentFrame) => currentFrame.pass(canvasSurface!, background!))
  }

  function startLoop() {
    if (!gpu || !canvasSurface || !background || loop) return
    const gpuClock = clock(gpu)
    loop = frameLoop(
      gpu,
      (currentFrame) => {
        pointerX += (targetPointerX - pointerX) * 0.025
        pointerY += (targetPointerY - pointerY) * 0.025
        background!.set({
          params: {
            time: gpuClock.time,
            pointer: [pointerX, pointerY],
          },
        })
        currentFrame.pass(canvasSurface!, background!)
      },
      { fps: 30 },
    )
  }

  function syncMotionPreference() {
    loop?.stop()
    loop = undefined
    if (document.hidden) return
    if (reducedMotion?.matches) renderStatic()
    else startLoop()
  }

  function handlePointerMove(event: PointerEvent) {
    targetPointerX = (event.clientX / window.innerWidth) * 2 - 1
    targetPointerY = (event.clientY / window.innerHeight) * 2 - 1
  }

  function createPlaceholderTexture(activeGpu: Gpu) {
    const texture = activeGpu.device.createTexture({
      kind: '2d',
      size: [1, 1],
      format: 'rgba8unorm',
      usage: ['copy_dst', 'texture_binding'],
      label: 'site-background-placeholder',
    })
    activeGpu.gpu.queue.writeTexture(
      { texture: texture.gpu },
      new Uint8Array([128, 128, 128, 255]),
      { bytesPerRow: 4 },
      { width: 1, height: 1 },
    )
    return texture
  }

  async function createPhotoTexture(activeGpu: Gpu, source: BackgroundPhotoSource) {
    const response = await fetch(source.url)
    if (!response.ok) throw new Error(`Photo texture request failed: ${response.status}`)

    const bitmap = await createImageBitmap(await response.blob())
    try {
      const texture = activeGpu.device.createTexture({
        kind: '2d',
        size: [bitmap.width, bitmap.height],
        format: 'rgba8unorm',
        usage: ['copy_dst', 'texture_binding', 'render_attachment'],
        label: 'site-background-photo',
      })
      activeGpu.gpu.queue.copyExternalImageToTexture(
        { source: bitmap },
        { texture: texture.gpu },
        { width: bitmap.width, height: bitmap.height },
      )
      return texture
    } finally {
      bitmap.close()
    }
  }

  async function updatePhotoTextures(sources: readonly BackgroundPhotoSource[]) {
    if (!gpu || !background || !sources.length) return

    const activeGpu = gpu
    const activeBackground = background
    const version = ++photoLoadVersion
    const selected = Array.from({ length: 5 }, (_, index) => sources[index % sources.length]!) as [
      BackgroundPhotoSource,
      BackgroundPhotoSource,
      BackgroundPhotoSource,
      BackgroundPhotoSource,
      BackgroundPhotoSource,
    ]

    try {
      const textures = (await Promise.all(
        selected.map((source) => createPhotoTexture(activeGpu, source)),
      )) as [Texture, Texture, Texture, Texture, Texture]
      if (disposed || version !== photoLoadVersion || activeGpu !== gpu) {
        textures.forEach((texture) => texture.destroy())
        return
      }

      activeBackground.set({
        photoA: textures[0],
        photoB: textures[1],
        photoC: textures[2],
        photoD: textures[3],
        photoE: textures[4],
        params: {
          photoAspects: [
            selected[0].aspect,
            selected[1].aspect,
            selected[2].aspect,
            selected[3].aspect,
          ],
          photoAspectE: selected[4].aspect,
          layoutA: [...selected[0].center, ...selected[0].halfSize],
          layoutB: [...selected[1].center, ...selected[1].halfSize],
          layoutC: [...selected[2].center, ...selected[2].halfSize],
          layoutD: [...selected[3].center, ...selected[3].halfSize],
          layoutE: [...selected[4].center, ...selected[4].halfSize],
          motionA: [selected[0].angle, selected[0].depth, ...selected[0].drift],
          motionB: [selected[1].angle, selected[1].depth, ...selected[1].drift],
          motionC: [selected[2].angle, selected[2].depth, ...selected[2].drift],
          motionD: [selected[3].angle, selected[3].depth, ...selected[3].drift],
          motionE: [selected[4].angle, selected[4].depth, ...selected[4].drift],
          photoMix: 1,
        },
      })
      photoTextures.forEach((texture) => texture.destroy())
      photoTextures = textures
      if (!loop) renderStatic()
    } catch (error) {
      console.warn('[site-background] Photo textures unavailable', error)
    }
  }

  function disposeGpuResources() {
    const activeLoop = loop
    const activeUnsubscribeResize = unsubscribeResize
    const activeSurface = canvasSurface
    const activeGpu = gpu
    const activePlaceholderTexture = placeholderTexture
    const activePhotoTextures = photoTextures

    photoLoadVersion++
    loop = undefined
    unsubscribeResize = undefined
    background = undefined
    canvasSurface = undefined
    gpu = undefined
    placeholderTexture = undefined
    photoTextures = []

    activeLoop?.stop()
    activeUnsubscribeResize?.()
    activeSurface?.dispose()
    activePlaceholderTexture?.destroy()
    activePhotoTextures.forEach((texture) => texture.destroy())
    activeGpu?.dispose()
  }

  watch(isDark, updateTheme)
  watch(photoSources, (sources) => void updatePhotoTextures(sources))

  onMounted(() => {
    const canvasElement = canvas.value
    if (!canvasElement) return

    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.addEventListener('change', syncMotionPreference)
    document.addEventListener('visibilitychange', syncMotionPreference)
    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    void (async () => {
      try {
        gpu = await init({ powerPreference: 'high-performance' })
        if (disposed) {
          disposeGpuResources()
          return
        }

        canvasSurface = surface(gpu, canvasElement, {
          alphaMode: 'premultiplied',
          dpr: [1, 1.5],
          label: 'site-particle-background',
        })
        placeholderTexture = createPlaceholderTexture(gpu)
        background = effect(gpu, homeBackground, {
          label: 'site-particle-field',
          set: {
            params: {
              resolution: canvasSurface.size,
              pointer: [0, 0],
              photoAspects: [1, 1, 1, 1],
              photoAspectE: 1,
              time: 0,
              darkMode: isDark.value ? 1 : 0,
              photoMix: 0,
              layoutA: [0, 0, 0, 0],
              layoutB: [0, 0, 0, 0],
              layoutC: [0, 0, 0, 0],
              layoutD: [0, 0, 0, 0],
              layoutE: [0, 0, 0, 0],
              motionA: [0, 0, 0, 0],
              motionB: [0, 0, 0, 0],
              motionC: [0, 0, 0, 0],
              motionD: [0, 0, 0, 0],
              motionE: [0, 0, 0, 0],
            },
            photoA: placeholderTexture,
            photoB: placeholderTexture,
            photoC: placeholderTexture,
            photoD: placeholderTexture,
            photoE: placeholderTexture,
            photoSampler: sampler(gpu, {
              minFilter: 'linear',
              magFilter: 'linear',
              addressModeU: 'clamp-to-edge',
              addressModeV: 'clamp-to-edge',
            }),
          },
        })
        unsubscribeResize = canvasSurface.onResize(() => {
          background?.set({ params: { resolution: canvasSurface!.size } })
        })
        syncMotionPreference()
        isReady.value = true
        void updatePhotoTextures(photoSources.value)
      } catch (error) {
        console.error('[site-vgpu-background] WebGPU initialization failed', error)
        isUnavailable.value = true
        disposeGpuResources()
      }
    })()
  })

  onBeforeUnmount(() => {
    disposed = true
    reducedMotion?.removeEventListener('change', syncMotionPreference)
    document.removeEventListener('visibilitychange', syncMotionPreference)
    window.removeEventListener('pointermove', handlePointerMove)
    disposeGpuResources()
  })

  return {
    isReady: readonly(isReady),
    isUnavailable: readonly(isUnavailable),
  }
}
