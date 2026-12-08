<script setup lang="ts">
import { animateMini, stagger, useInView, useReducedMotion } from 'motion-v'
import { prepareMotionRevealKey } from '~/utils/motionReveal'

const props = withDefaults(
  defineProps<{
    as?: 'div' | 'section' | 'header' | 'article' | 'aside' | 'li' | 'p'
    /** Delay in seconds, matching Motion's API. */
    delay?: number
  }>(),
  { as: 'div', delay: 0 },
)

const scope = useTemplateRef<HTMLElement>('scope')
const hydrating = useNuxtApp().isHydrating
const prepareBeforePaint = inject(prepareMotionRevealKey, false)
const startTranslate = prepareBeforePaint ? '0px 10px' : '0px 22px'
const reducedMotion = useReducedMotion()
const observedScope = computed(() =>
  import.meta.client && 'IntersectionObserver' in window && scope.value instanceof HTMLElement
    ? scope.value
    : undefined,
)
const isInView = useInView(observedScope, { once: true, amount: 0.01 })
let hasPlayed = false
let cleanups: Array<() => void> = []
let preparedTargets: ReturnType<typeof captureTargets> | undefined

function finish() {
  hasPlayed = true
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  preparedTargets = undefined
}

function captureTargets(root: HTMLElement) {
  // Nested groups own their own sequence. Only explicitly marked content moves.
  const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-motion-reveal]')).filter(
    (target) => target.closest('[data-motion-group]') === root,
  )
  return targets.map((target) => {
    const computedStyle = getComputedStyle(target)
    const opacity = Number(computedStyle.opacity)
    const translate = computedStyle.translate
    const original = ['opacity', 'translate'].map((property) => ({
      property,
      value: target.style.getPropertyValue(property),
      priority: target.style.getPropertyPriority(property),
    }))
    function restoreStyles() {
      original.forEach(({ property, value, priority }) => {
        if (value) target.style.setProperty(property, value, priority)
        else target.style.removeProperty(property)
      })
    }
    return { target, opacity, translate, restoreStyles }
  })
}

onMounted(() => {
  const root = observedScope.value
  if (!prepareBeforePaint || !root || hasPlayed || reducedMotion.value) return
  // The initial HTML may already be visible by hydration. Leave it at rest.
  if (hydrating && root.getBoundingClientRect().top < window.innerHeight) {
    finish()
    return
  }

  // Arm client-mounted and below-the-fold content before the first visible frame.
  preparedTargets = captureTargets(root)
  cleanups = preparedTargets.map(({ target, restoreStyles }) => {
    target.style.opacity = '0'
    target.style.translate = startTranslate
    return restoreStyles
  })
  if (isInView.value) reveal()
})

function reveal() {
  if (hasPlayed || !scope.value || (prepareBeforePaint && !preparedTargets)) return
  const root = scope.value
  if (reducedMotion.value || root.contains(document.activeElement)) {
    finish()
    return
  }
  hasPlayed = true

  const delay = Number.isFinite(props.delay) ? Math.min(0.8, Math.max(0, props.delay)) : 0
  const staggerDelay = stagger(prepareBeforePaint ? 0.085 : 0.15, { startDelay: delay })
  const keepOpacity = !prepareBeforePaint && hydrating && window.scrollY === 0
  const entries = preparedTargets ?? captureTargets(root)
  preparedTargets = undefined

  cleanups = entries.map(({ target, opacity, translate, restoreStyles }, index) => {
    const controls = animateMini(
      target,
      {
        // Keep above-the-fold SSR content visible as the initial document hydrates.
        ...(keepOpacity ? {} : { opacity: [0, opacity] }),
        translate: [startTranslate, translate === 'none' ? '0px 0px' : translate],
      },
      {
        duration: prepareBeforePaint ? 0.58 : 1.15,
        delay: staggerDelay(Math.min(index, 10), entries.length),
        ease: [0.22, 0.61, 0.36, 1],
      },
    )
    let restored = false
    const restore = () => {
      if (restored) return
      restored = true
      controls.stop()
      restoreStyles()
    }
    void controls.finished.then(restore, restore)
    return restore
  })
}

watch(isInView, (visible) => {
  if (visible) reveal()
})
watch(reducedMotion, (reduce) => {
  if (reduce) finish()
})
onBeforeUnmount(finish)
</script>

<template>
  <component :is="as" ref="scope" data-motion-group @focusin="finish" @pointerdown="finish">
    <slot />
  </component>
</template>
