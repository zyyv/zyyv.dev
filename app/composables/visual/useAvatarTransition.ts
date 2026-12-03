import { animateMini, useReducedMotion } from 'motion-v'
import type { Ref } from 'vue'

export function useAvatarTransition(content: Ref<HTMLElement | null>) {
  if (import.meta.server) return

  const router = useRouter()
  const route = useRoute()
  const reducedMotion = useReducedMotion()
  let pending: { path: string; origin: DOMRect } | undefined
  let animation: ReturnType<typeof animateMini> | undefined

  function getAvatar(path: string) {
    const placement = path === '/' ? 'hero' : 'header'
    return content.value?.querySelector<HTMLElement>(`[data-avatar-placement="${placement}"]`)
  }

  function isVisible(bounds: DOMRect) {
    return bounds.width > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight
  }

  const removeGuard = router.beforeResolve((to) => {
    pending = undefined
    if (reducedMotion.value || (to.path === '/') === (route.path === '/')) return

    const origin = getAvatar(route.path)?.getBoundingClientRect()
    if (origin && isVisible(origin)) pending = { path: to.path, origin }
  })

  // Nuxt's route updates when the incoming page resolves. Measure the avatar
  // then, so async pages can load without freezing the old page.
  watch(
    () => route.path,
    (path) => {
      if (pending?.path !== path) return
      const { origin } = pending
      pending = undefined
      const avatar = getAvatar(path)
      const destination = avatar?.getBoundingClientRect()
      if (!avatar || !destination || !isVisible(destination) || reducedMotion.value) return

      animation?.cancel()
      const x = origin.left - destination.left
      const y = origin.top - destination.top
      const scale = origin.width / destination.width
      const current = animateMini(
        avatar,
        {
          transform: [`translate(${x}px, ${y}px) scale(${scale})`, 'translate(0px, 0px) scale(1)'],
        },
        {
          duration: 0.62,
          ease: [0.22, 0.61, 0.36, 1],
        },
      )
      animation = current
      void current.finished.then(() => {
        if (animation !== current) return
        animation = undefined
        avatar.style.removeProperty('transform')
      })
    },
    { flush: 'post' },
  )

  watch(reducedMotion, (reduce) => {
    if (!reduce) return
    animation?.cancel()
    animation = undefined
  })

  onScopeDispose(() => {
    removeGuard()
    animation?.cancel()
  })
}
