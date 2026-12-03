export function proseHeadingClick(event: MouseEvent, id: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const element = document.getElementById(id)
  if (!element) return

  event.preventDefault()
  window.history.replaceState(window.history.state, '', `#${id}`)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
}
