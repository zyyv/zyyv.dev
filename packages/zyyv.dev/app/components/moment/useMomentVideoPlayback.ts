import {
  createSharedComposable,
  useDocumentVisibility,
  useEventListener,
  useResizeObserver,
} from '@vueuse/core'
import { onScopeDispose, shallowReactive, watch } from 'vue'

export const useMomentVideoPlayback = createSharedComposable(() => {
  const posts = shallowReactive(new Map<HTMLElement, () => HTMLVideoElement | undefined>())
  const visibility = useDocumentVisibility()
  let centeredVideo: HTMLVideoElement | undefined
  let playingVideo: HTMLVideoElement | undefined
  let frame: number | undefined
  let feedSuspended = false

  function setPlayingVideo(video?: HTMLVideoElement) {
    if (playingVideo === video) return
    playingVideo?.pause()
    playingVideo = video
  }

  function isVisible(video: HTMLVideoElement, viewportHeight: number) {
    const { top, bottom, height } = video.getBoundingClientRect()
    const visibleHeight = Math.min(bottom, viewportHeight) - Math.max(top, 0)
    return height > 0 && visibleHeight >= Math.min(height, viewportHeight) / 2
  }

  function updatePlayback() {
    frame = undefined
    if (feedSuspended || visibility.value !== 'visible') return

    const viewportHeight = window.innerHeight
    const center = viewportHeight / 2
    let nextVideo: HTMLVideoElement | undefined
    for (const [post, getActiveVideo] of posts) {
      const { top, bottom } = post.getBoundingClientRect()
      if (top > center || bottom <= center) continue
      const video = getActiveVideo()
      if (video && isVisible(video, viewportHeight)) {
        nextVideo = video
        break
      }
    }

    const previousVideo = centeredVideo
    centeredVideo = nextVideo
    if (nextVideo && nextVideo !== previousVideo) {
      setPlayingVideo(nextVideo)
      if (nextVideo.paused) {
        nextVideo.muted = true
        // Manual playback is still available if the browser blocks autoplay.
        void nextVideo.play().catch(() => {})
      }
    } else if (playingVideo) {
      const leftCenter = playingVideo === previousVideo && !nextVideo
      if (leftCenter || !isVisible(playingVideo, viewportHeight)) setPlayingVideo()
    }
  }

  function schedulePlayback() {
    if (feedSuspended || (!posts.size && !playingVideo)) return
    frame ??= requestAnimationFrame(updatePlayback)
  }

  function suspendFeed() {
    feedSuspended = true
    setPlayingVideo()
    return () => {
      feedSuspended = false
      schedulePlayback()
    }
  }

  function registerPost(
    post: HTMLElement,
    track: HTMLElement,
    getActiveVideo: () => HTMLVideoElement | undefined,
  ) {
    posts.set(post, getActiveVideo)
    schedulePlayback()
    return () => {
      posts.delete(post)
      if (playingVideo && track.contains(playingVideo)) setPlayingVideo()
      if (centeredVideo && track.contains(centeredVideo)) centeredVideo = undefined
      schedulePlayback()
    }
  }

  function handlePlay(event: Event) {
    const video = event.currentTarget
    if (!(video instanceof HTMLVideoElement) || video.paused) return
    if (!feedSuspended && visibility.value === 'visible') setPlayingVideo(video)
    else video.pause()
  }

  useEventListener(['scroll', 'resize'], schedulePlayback, { passive: true })
  useResizeObserver(() => {
    const cards = [...posts.keys()]
    return [cards[0]?.closest('main'), ...cards]
  }, schedulePlayback)
  watch(visibility, (state) => {
    if (state === 'visible') schedulePlayback()
    else {
      centeredVideo = undefined
      setPlayingVideo()
    }
  })
  onScopeDispose(() => {
    if (frame !== undefined) cancelAnimationFrame(frame)
    setPlayingVideo()
  })

  return { registerPost, schedulePlayback, handlePlay, suspendFeed }
})
