import type { Ref } from 'vue'
import type { Effect, FrameLoopHandle, Gpu, Surface } from 'vgpu'
import { clock, effect, frame, frameLoop, init, surface } from 'vgpu'
import homeBackground from '~/assets/shaders/home-background.wgsl'

export function useVgpuBackground(
  canvas: Readonly<Ref<HTMLCanvasElement | null>>,
  isDark: Ref<boolean>,
) {
  const isReady = shallowRef(false)
  const isUnavailable = shallowRef(false)

  let gpu: Gpu | undefined
  let canvasSurface: Surface | undefined
  let background: Effect | undefined
  let loop: FrameLoopHandle | undefined
  let unsubscribeResize: (() => void) | undefined
  let reducedMotion: MediaQueryList | undefined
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

  function disposeGpuResources() {
    const activeLoop = loop
    const activeUnsubscribeResize = unsubscribeResize
    const activeSurface = canvasSurface
    const activeGpu = gpu

    loop = undefined
    unsubscribeResize = undefined
    background = undefined
    canvasSurface = undefined
    gpu = undefined

    activeLoop?.stop()
    activeUnsubscribeResize?.()
    activeSurface?.dispose()
    activeGpu?.dispose()
  }

  watch(isDark, updateTheme)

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
        background = effect(gpu, homeBackground, {
          label: 'site-particle-field',
          set: {
            params: {
              resolution: canvasSurface.size,
              pointer: [0, 0],
              time: 0,
              darkMode: isDark.value ? 1 : 0,
            },
          },
        })
        unsubscribeResize = canvasSurface.onResize(() => {
          background?.set({ params: { resolution: canvasSurface!.size } })
        })
        syncMotionPreference()
        isReady.value = true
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
