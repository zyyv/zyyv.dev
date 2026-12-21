import type { Moment } from '#shared/types/moment'

export default defineNuxtPlugin((nuxtApp) => {
  const selectedMoment = useState<Moment | null>('selected-moment', () => null)
  const activeMomentId = useState('moment-transition', () => '')
  let pendingMomentId = ''
  let activeTransition: ViewTransition | undefined

  addRouteMiddleware(
    'moment-view-transition',
    (to, from) => {
      pendingMomentId = ''
      if (from.name === 'moments' && to.name === 'moments-id') {
        const selected = selectedMoment.value
        if (selected && selected.id === to.params.id) pendingMomentId = selected.id
      } else if (from.name === 'moments-id' && to.name === 'moments') {
        pendingMomentId = String(from.params.id)
      }

      if (pendingMomentId) to.meta.viewTransition = true
    },
    { global: true },
  )

  nuxtApp.hook('page:view-transition:start', async (transition) => {
    activeTransition = transition
    activeMomentId.value = pendingMomentId
    pendingMomentId = ''
    document.documentElement.dataset.pageTransition = 'active'

    const cleanup = () => {
      if (activeTransition !== transition) return
      activeTransition = undefined
      activeMomentId.value = ''
      delete document.documentElement.dataset.pageTransition
    }

    void transition.finished.then(cleanup, cleanup)
    await nextTick()
  })
})
