import type { ComputedRef, ShallowRef } from 'vue'
import type { Draw, Effect, Gpu, StorageBuffer, Surface, Texture } from 'vgpu'
import type { Photo } from '~/types'
import { draw, effect, frame, init, sampler, storage, surface } from 'vgpu'
import photoTunnel from '~/assets/shaders/photo-tunnel.wgsl'
import tunnelBackground from '~/assets/shaders/tunnel-background.wgsl'
import { hashFraction } from '~/utils/shuffle'

const MAX_PHOTOS = 24
const TEXTURE_SIZE = 512
const ITEM_FLOATS = 8

interface TunnelItem {
  data: readonly [number, number, number, number, number, number, number, number]
  zIndex: number
}

async function validateShader(activeGpu: Gpu, code: string, label: string) {
  if (!import.meta.dev) return
  const module = activeGpu.gpu.createShaderModule({ code, label: `${label}.validation` })
  const info = await module.getCompilationInfo()
  const errors = info.messages.filter((message) => message.type === 'error')
  if (!errors.length) return
  throw new Error(
    errors
      .map((message) => `${label}:${message.lineNum}:${message.linePos} ${message.message}`)
      .join('\n'),
  )
}

export function useVgpuPhotoTunnel(
  canvas: Readonly<ShallowRef<HTMLCanvasElement | null>>,
  section: Readonly<ShallowRef<HTMLElement | null>>,
  photos: ComputedRef<readonly Photo[]>,
  isDark: ComputedRef<boolean>,
) {
  const isReady = shallowRef(false)
  const isUnavailable = shallowRef(false)
  const isReducedMotion = shallowRef(false)

  let gpu: Gpu | undefined
  let canvasSurface: Surface | undefined
  let background: Effect | undefined
  let photoDraw: Draw | undefined
  let itemBuffer: StorageBuffer | undefined
  let photoTexture: Texture | undefined
  let placeholderTexture: Texture | undefined
  let unsubscribeResize: (() => void) | undefined
  let motionPreference: MediaQueryList | undefined
  let frameId = 0
  let progress = 0
  let photoCount = 0
  let loadVersion = 0
  let disposed = false

  function visiblePhotos() {
    return photos.value.slice(0, MAX_PHOTOS)
  }

  function createItemData(activePhotos: readonly Photo[]) {
    const width = Math.max(canvasSurface?.size[0] ?? window.innerWidth, 1)
    const height = Math.max(canvasSurface?.size[1] ?? window.innerHeight, 1)
    const viewportAspect = width / height
    const mobile = window.innerWidth < 768
    const lastIndex = Math.max(activePhotos.length - 1, 1)

    const items = activePhotos.map<TunnelItem>((photo, index) => {
      const desktopWidth = 14 + hashFraction(photo.id, 11) * 13
      const desktopLeft = 3 + hashFraction(photo.id, 23) * (94 - desktopWidth)
      const mobileWidth = 34 + hashFraction(photo.id, 37) * 22
      const mobileLeft = 3 + hashFraction(photo.id, 41) * (94 - mobileWidth)
      const top = mobile ? 8 + hashFraction(photo.id, 71) * 68 : 7 + hashFraction(photo.id, 67) * 66
      const widthRatio = (mobile ? mobileWidth : desktopWidth) / 100
      const leftRatio = (mobile ? mobileLeft : desktopLeft) / 100
      const aspect = Math.max(photo.width / Math.max(photo.height, 1), 0.1)
      const heightRatio = (widthRatio * viewportAspect) / aspect
      const angle = ((-6.5 + hashFraction(photo.id, 53) * 13) * Math.PI) / 180
      const delay = (index / lastIndex) * 0.74
      const zIndex = 2 + Math.floor(hashFraction(photo.id, 79) * 8)

      return {
        data: [
          leftRatio + widthRatio * 0.5,
          top / 100 + heightRatio * 0.5,
          widthRatio * 0.5,
          heightRatio * 0.5,
          angle,
          delay,
          index,
          hashFraction(photo.id, 97),
        ],
        zIndex,
      }
    })

    items.sort((a, b) => a.zIndex - b.zIndex)
    const values = new Float32Array(MAX_PHOTOS * ITEM_FLOATS)
    items.forEach((item, index) => values.set(item.data, index * ITEM_FLOATS))
    return values
  }

  function updateProgress() {
    const element = section.value
    if (!element) return
    const rect = element.getBoundingClientRect()
    const distance = Math.max(element.offsetHeight - window.innerHeight, 1)
    progress = Math.min(Math.max(-rect.top / distance, 0), 1)
  }

  function render() {
    frameId = 0
    if (!gpu || !canvasSurface || !background || !photoDraw || !photoCount) return
    updateProgress()
    const params = {
      resolution: canvasSurface.size,
      progress,
      darkMode: isDark.value ? 1 : 0,
    }
    background.set({ params })
    photoDraw.set({ params })
    frame(gpu, (currentFrame) => {
      currentFrame.pass({ target: canvasSurface!, clear: [0, 0, 0, 0] }, (pass) => {
        pass.draw(background!)
        pass.draw(photoDraw!, { instances: photoCount })
      })
    })
  }

  function requestRender() {
    if (!frameId) frameId = window.requestAnimationFrame(render)
  }

  function writeItemData() {
    if (!itemBuffer) return
    itemBuffer.write(createItemData(visiblePhotos()))
  }

  function createPlaceholder(activeGpu: Gpu) {
    const texture = activeGpu.device.createTexture({
      kind: '2d-array',
      size: [1, 1],
      layers: 1,
      format: 'rgba8unorm-srgb',
      usage: ['copy_dst', 'texture_binding'],
      label: 'home-photo-tunnel-placeholder',
    })
    activeGpu.gpu.queue.writeTexture(
      { texture: texture.gpu },
      new Uint8Array([128, 128, 128, 255]),
      { bytesPerRow: 4 },
      { width: 1, height: 1, depthOrArrayLayers: 1 },
    )
    return texture
  }

  async function loadPhotoTexture(activeGpu: Gpu, activePhotos: readonly Photo[]) {
    const texture = activeGpu.device.createTexture({
      kind: '2d-array',
      size: [TEXTURE_SIZE, TEXTURE_SIZE],
      layers: activePhotos.length,
      format: 'rgba8unorm-srgb',
      usage: ['copy_dst', 'texture_binding'],
      label: 'home-photo-tunnel-array',
    })

    try {
      await Promise.all(
        activePhotos.map(async (photo, layer) => {
          const response = await fetch(
            `/api/photo-assets/${encodeURIComponent(photo.id)}/thumbnail`,
          )
          if (!response.ok) throw new Error(`Photo ${photo.id} failed with ${response.status}`)
          const bitmap = await createImageBitmap(await response.blob())
          try {
            const stagingCanvas = document.createElement('canvas')
            stagingCanvas.width = TEXTURE_SIZE
            stagingCanvas.height = TEXTURE_SIZE
            const context = stagingCanvas.getContext('2d')
            if (!context) throw new Error('2D staging canvas is unavailable')
            context.drawImage(bitmap, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
            const imageData = context.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
            activeGpu.gpu.queue.writeTexture(
              { texture: texture.gpu, origin: [0, 0, layer] },
              imageData.data,
              { bytesPerRow: TEXTURE_SIZE * 4, rowsPerImage: TEXTURE_SIZE },
              { width: TEXTURE_SIZE, height: TEXTURE_SIZE, depthOrArrayLayers: 1 },
            )
          } finally {
            bitmap.close()
          }
        }),
      )
      return texture
    } catch (error) {
      texture.destroy()
      throw error
    }
  }

  async function updatePhotos() {
    if (!gpu || !photoDraw) return
    const activeGpu = gpu
    const activeDraw = photoDraw
    const activePhotos = visiblePhotos()
    const version = ++loadVersion
    if (!activePhotos.length) return

    try {
      const texture = await loadPhotoTexture(activeGpu, activePhotos)
      if (disposed || version !== loadVersion || activeGpu !== gpu) {
        texture.destroy()
        return
      }
      activeDraw.set({ photos: texture })
      photoTexture?.destroy()
      photoTexture = texture
      photoCount = activePhotos.length
      writeItemData()
      render()
      isReady.value = true
    } catch (error) {
      if (version !== loadVersion) return
      console.error('[home-photo-tunnel] Photo textures unavailable', error)
      isUnavailable.value = true
      disposeGpuResources()
    }
  }

  function disposeGpuResources() {
    loadVersion++
    if (frameId) window.cancelAnimationFrame(frameId)
    frameId = 0
    unsubscribeResize?.()
    canvasSurface?.dispose()
    photoTexture?.destroy()
    placeholderTexture?.destroy()
    gpu?.dispose()
    unsubscribeResize = undefined
    canvasSurface = undefined
    itemBuffer = undefined
    photoTexture = undefined
    placeholderTexture = undefined
    photoDraw = undefined
    background = undefined
    gpu = undefined
    photoCount = 0
    isReady.value = false
  }

  async function initialize() {
    const canvasElement = canvas.value
    if (!canvasElement || gpu || isReducedMotion.value) return
    isUnavailable.value = false

    let activeGpu: Gpu | undefined
    try {
      activeGpu = await init({ powerPreference: 'high-performance' })
      if (disposed || isReducedMotion.value || gpu) {
        activeGpu.dispose()
        return
      }
      gpu = activeGpu
      await Promise.all([
        validateShader(activeGpu, tunnelBackground.wgsl, 'home-photo-tunnel-space'),
        validateShader(activeGpu, photoTunnel.wgsl, 'home-photo-tunnel-photos'),
      ])
      if (gpu !== activeGpu) return
      canvasSurface = surface(activeGpu, canvasElement, {
        alphaMode: 'premultiplied',
        dpr: [1, 1.5],
        label: 'home-photo-tunnel',
      })
      itemBuffer = storage(
        activeGpu,
        MAX_PHOTOS * ITEM_FLOATS * Float32Array.BYTES_PER_ELEMENT,
        'read',
      )
      placeholderTexture = createPlaceholder(activeGpu)
      background = effect(activeGpu, tunnelBackground, {
        label: 'home-photo-tunnel-space',
        set: {
          params: { resolution: canvasSurface.size, progress: 0, darkMode: isDark.value ? 1 : 0 },
        },
      })
      photoDraw = draw(activeGpu, {
        shader: photoTunnel,
        label: 'home-photo-tunnel-photos',
        vertices: 6,
        blend: 'premultiplied',
        set: {
          params: { resolution: canvasSurface.size, progress: 0, darkMode: isDark.value ? 1 : 0 },
          items: itemBuffer,
          photos: placeholderTexture,
          photoSampler: sampler(activeGpu, {
            minFilter: 'linear',
            magFilter: 'linear',
            addressModeU: 'clamp-to-edge',
            addressModeV: 'clamp-to-edge',
          }),
        },
      })
      writeItemData()
      await Promise.all([background.compile(canvasSurface), photoDraw.compile(canvasSurface)])
      if (gpu !== activeGpu) return
      unsubscribeResize = canvasSurface.onResize(() => {
        writeItemData()
        requestRender()
      })
      await updatePhotos()
    } catch (error) {
      if (disposed || isReducedMotion.value || (activeGpu && gpu !== activeGpu)) return
      console.error(
        '[home-photo-tunnel] WebGPU initialization failed',
        error,
        error instanceof Error ? error.cause : undefined,
      )
      isUnavailable.value = true
      disposeGpuResources()
    }
  }

  function syncMotionPreference() {
    isReducedMotion.value = motionPreference?.matches ?? false
    if (isReducedMotion.value) disposeGpuResources()
    else void initialize()
  }

  watch(isDark, requestRender)
  watch(photos, () => {
    if (gpu) void updatePhotos()
  })

  onMounted(async () => {
    await nextTick()
    motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    motionPreference.addEventListener('change', syncMotionPreference)
    isReducedMotion.value = motionPreference.matches
    window.addEventListener('scroll', requestRender, { passive: true })
    window.addEventListener('resize', requestRender, { passive: true })
    if (!isReducedMotion.value) await initialize()
  })

  onBeforeUnmount(() => {
    disposed = true
    motionPreference?.removeEventListener('change', syncMotionPreference)
    window.removeEventListener('scroll', requestRender)
    window.removeEventListener('resize', requestRender)
    disposeGpuResources()
  })

  return {
    isReady: readonly(isReady),
    isReducedMotion: readonly(isReducedMotion),
    isUnavailable: readonly(isUnavailable),
  }
}
