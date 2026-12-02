export default defineNuxtPlugin(() => {
  const { start } = useSiteStats()
  const scope = effectScope()
  // Keep SSR footer values stable through hydration and let the first render
  // finish before opening analytics connections. Retain cleanup ownership.
  onNuxtReady(() => scope.run(start))
  onScopeDispose(() => scope.stop())
})
