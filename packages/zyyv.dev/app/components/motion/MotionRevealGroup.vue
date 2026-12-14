<script setup lang="ts">
import { animateMini, inView, stagger, useReducedMotion } from 'motion-v'

const props = withDefaults(
  defineProps<{
    as?: 'div' | 'section' | 'header' | 'article' | 'aside' | 'li' | 'p'
    /** Delay in seconds, matching Motion's API. */
    delay?: number
    /** Match blocks that should reveal independently as they enter the viewport. */
    blockSelector?: string
  }>(),
  { as: 'div', delay: 0 },
)

const scope = useTemplateRef<HTMLElement>('scope')
const hydrating = useNuxtApp().isHydrating
const reducedMotion = useReducedMotion()
const pending = new Map<Element, ReturnType<typeof prepareTarget>>()
let stopObserving: (() => void) | undefined

function finish() {
  stopObserving?.()
  pending.forEach(({ restore }) => restore())
}

function finishInteraction(event: Event) {
  if (!props.blockSelector) {
    finish()
    return
  }
  if (!(event.target instanceof Node)) return
  const target = event.target
  pending.forEach(({ restore }, block) => {
    if (block.contains(target)) restore()
  })
}

function prepareTarget(target: HTMLElement) {
  const { opacity, translate } = getComputedStyle(target)
  const original = ['opacity', 'translate'].map((property) => ({
    property,
    value: target.style.getPropertyValue(property),
    priority: target.style.getPropertyPriority(property),
  }))
  let animation: ReturnType<typeof animateMini> | undefined

  function restore() {
    if (!pending.delete(target)) return
    animation?.cancel()
    original.forEach(({ property, value, priority }) => {
      if (value) target.style.setProperty(property, value, priority)
      else target.style.removeProperty(property)
    })
  }

  function play(delay: number) {
    const block = Boolean(props.blockSelector)
    animation = animateMini(
      target,
      {
        opacity: [0, Number(opacity)],
        translate: [block ? '0px 12px' : '0px 10px', translate === 'none' ? '0px 0px' : translate],
      },
      {
        duration: block ? 0.32 : 0.44,
        delay,
        ease: [0.22, 0.61, 0.36, 1],
      },
    )
    void animation.finished.then(restore, restore)
  }

  return { play, restore, stop: () => animation?.stop() }
}

onMounted(() => {
  const root = scope.value
  if (!root || reducedMotion.value || !('IntersectionObserver' in window) || !root.animate) return

  const selector = props.blockSelector ?? '[data-motion-reveal]'
  const targets = Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((target) => {
    if (!(target instanceof HTMLElement) || target.closest('[data-motion-group]') !== root)
      return false
    if (target.contains(document.activeElement)) return false
    // Let the server-rendered content finish its first paint without restarting it.
    return !hydrating || target.getBoundingClientRect().top >= window.innerHeight
  })
  if (!targets.length) return

  // Stop first-paint animations on offscreen targets before reading their resting styles.
  if (hydrating) targets.forEach((target) => target.setAttribute('data-motion-prepared', ''))
  // Read destination styles first, then hide pending targets before the browser paints.
  targets.forEach((target) => pending.set(target, prepareTarget(target)))
  targets.forEach((target) => {
    target.style.opacity = '0'
  })

  const delay = Number.isFinite(props.delay) ? Math.min(0.28, Math.max(0, props.delay)) : 0
  if (props.blockSelector) {
    stopObserving = inView(targets, (target) => pending.get(target)?.play(delay))
  } else {
    const staggerDelay = stagger(0.05, { startDelay: delay })
    stopObserving = inView(root, () => {
      Array.from(pending.values()).forEach(({ play }, index) => {
        play(staggerDelay(Math.min(index, 5), pending.size))
      })
    })
  }
})
watch(reducedMotion, (reduce) => {
  if (reduce) finish()
})
onBeforeUnmount(() => {
  stopObserving?.()
  // Keep the current frame while Vue's page leave transition removes the DOM.
  pending.forEach(({ stop }) => stop())
  pending.clear()
})
</script>

<template>
  <component
    :is="as"
    ref="scope"
    data-motion-group
    @focusin="finishInteraction"
    @pointerdown="finishInteraction"
  >
    <slot />
  </component>
</template>
