import { forgetPreloadedImage, isImagePreloaded, preloadImage } from '~/utils/preloadImage'
import type { ImageLoadProgress } from '~/utils/preloadImage'

export type SuperImageResourceStatus = 'idle' | 'loading' | 'loaded' | 'error'

// Remember successful URLs across virtualized remounts while the image cache
// separately limits how many decoded images it retains.
const statusCache = new Map<string, true | Promise<boolean>>()

export function isSuperImageCached(source: string): boolean {
  return Boolean(source && (statusCache.get(source) === true || isImagePreloaded(source)))
}

export function preloadSuperImage(
  source: string,
  options: {
    fetchPriority?: 'high' | 'low' | 'auto'
    expectedBytes?: number
    onProgress?: (progress: ImageLoadProgress) => void
  } = {},
): Promise<boolean> {
  if (!source || !import.meta.client) return Promise.resolve(false)

  if (isSuperImageCached(source)) return Promise.resolve(true)
  const pending = statusCache.get(source)
  if (pending && pending !== true) return pending

  const request: Promise<boolean> = preloadImage(source, {
    expectedBytes: options.expectedBytes,
    fetchPriority: options.fetchPriority,
    onProgress: options.onProgress,
  }).then((loaded) => {
    const current = statusCache.get(source)
    if (current !== request) return current === true

    if (loaded) markSuperImageLoaded(source)
    else statusCache.delete(source)
    return loaded
  })

  statusCache.set(source, request)
  return request
}

export function markSuperImageLoaded(source: string) {
  if (source && import.meta.client) statusCache.set(source, true)
}

export function forgetSuperImage(source: string) {
  if (!source) return
  statusCache.delete(source)
  forgetPreloadedImage(source)
}
