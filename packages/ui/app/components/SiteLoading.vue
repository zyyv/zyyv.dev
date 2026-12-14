<script setup lang="ts">
import { animateMini, motion, useReducedMotion } from 'motion-v'
import { computed, onBeforeUnmount, watch } from 'vue'
import SiteLoadingIllustration from './SiteLoadingIllustration.vue'

const {
  active,
  label = 'Loading…',
  variant = 'inline',
  progress,
} = defineProps<{
  active: boolean
  label?: string
  variant?: 'inline' | 'mark' | 'bar' | 'posts' | 'post' | 'moments' | 'photos'
  progress?: number
}>()

const slots = defineSlots<{
  default?(): unknown
  loading?(): unknown
}>()

const reducedMotion = useReducedMotion()
const dots = [0, 1, 2]
const dotTransition = (index: number) => ({
  duration: 1.15,
  delay: index * 0.16,
  ease: 'easeInOut' as const,
  repeat: Infinity,
})
const illustration = computed(() => {
  if (variant === 'posts' || variant === 'post') return 'terra'
  if (variant === 'moments') return 'ember'
  if (variant === 'photos') return 'glacia'
})
let finishExit: (() => void) | undefined

function leave(element: Element, done: () => void) {
  element.setAttribute('aria-hidden', 'true')
  if (reducedMotion.value || !(element instanceof HTMLElement) || !element.animate) {
    done()
    return
  }

  finishExit?.()
  const illustrated = Boolean(illustration.value && !slots.loading)
  const lift = variant !== 'bar' && variant !== 'mark'
  const animation = animateMini(
    element,
    {
      opacity: illustrated ? [1, 0.96, 0] : [1, 0],
      scale: illustrated ? [1, 0.98, 0.91] : [1, 1],
      translate: ['0px 0px', lift ? '0px -5px' : '0px 0px'],
    },
    {
      duration: illustrated ? 0.38 : 0.24,
      opacity: illustrated ? { times: [0, 0.36, 1] } : undefined,
      ease: [0.22, 0.61, 0.36, 1],
    },
  )
  function finish() {
    if (finishExit !== finish) return
    finishExit = undefined
    animation.cancel()
    done()
  }

  finishExit = finish
  void animation.finished.then(finish, finish)
}

watch(reducedMotion, (reduce) => {
  if (reduce) finishExit?.()
})
onBeforeUnmount(() => finishExit?.())
</script>

<template>
  <component
    :is="variant === 'mark' ? 'span' : 'div'"
    class="site-loading"
    :class="[
      `site-loading--${variant}`,
      {
        'site-loading--swap': $slots.default,
        'site-loading--illustrated': illustration && !$slots.loading,
      },
    ]"
  >
    <Transition :css="false" @leave="leave">
      <component
        :is="variant === 'mark' ? 'span' : 'div'"
        v-if="active"
        class="site-loading__placeholder"
        :role="variant === 'mark' && progress !== undefined ? 'progressbar' : 'status'"
        :aria-label="variant === 'mark' && progress !== undefined ? label : undefined"
        :aria-valuenow="variant === 'mark' ? progress : undefined"
      >
        <SiteLoadingIllustration
          v-if="illustration && !$slots.loading"
          :key="illustration"
          :design="illustration"
          class="site-loading__art"
        />

        <span class="site-loading__caption">
          <span
            v-if="variant === 'bar'"
            class="site-loading__progress"
            :style="{ scale: `${(progress ?? 0) / 100} 1` }"
            aria-hidden="true"
          />
          <SiteLoadingIllustration
            v-else-if="variant === 'inline' || (variant === 'mark' && !$slots.loading)"
            design="compact"
            class="site-loading__glyph"
          />
          <span class="site-loading__label">{{ label.replace(/…+$/, '') }}</span>
          <span v-if="variant !== 'bar'" class="site-loading__dots" aria-hidden="true">
            <motion.span
              v-for="index in dots"
              :key="index"
              :initial="{ opacity: 0.25, y: 0 }"
              :animate="
                reducedMotion
                  ? { opacity: 0.55, y: 0 }
                  : { opacity: [0.25, 1, 0.25], y: [0, -3, 0] }
              "
              :transition="reducedMotion ? { duration: 0 } : dotTransition(index)"
            />
          </span>
        </span>

        <component
          :is="variant === 'mark' ? 'span' : 'div'"
          v-if="$slots.loading"
          class="site-loading__custom"
          aria-hidden="true"
        >
          <slot name="loading" />
        </component>
      </component>
    </Transition>

    <component
      :is="variant === 'mark' ? 'span' : 'div'"
      v-if="!active && $slots.default"
      class="site-loading__content"
    >
      <slot />
    </component>
  </component>
</template>

<style scoped>
.site-loading {
  position: relative;
  display: grid;
  min-width: 0;
  min-height: 0;
}

.site-loading__placeholder,
.site-loading__content {
  grid-area: 1 / 1;
  min-width: 0;
  min-height: 0;
}

.site-loading__placeholder {
  align-self: start;
  pointer-events: none;
  user-select: none;
}

.site-loading--swap > .site-loading__placeholder[aria-hidden='true'] {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.site-loading__caption {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  font-size: 0.85rem;
  font-weight: 500;
  letter-spacing: 0.03em;
}

.site-loading__glyph {
  flex: none;
  width: 1.35rem;
  height: 1.35rem;
}

.site-loading__dots {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.site-loading__dots span {
  width: 0.3rem;
  height: 0.3rem;
  border-radius: 50%;
  background: var(--site-loading-accent);
}

.site-loading--mark {
  display: inline-grid;
  vertical-align: middle;
}

.site-loading--mark .site-loading__glyph {
  width: 1em;
  height: 1em;
}

.site-loading--mark .site-loading__custom {
  display: grid;
  margin: 0;
  place-items: center;
}

.site-loading--bar {
  position: fixed;
  z-index: 999999;
  inset: 0 0 auto;
  pointer-events: none;
}

.site-loading__progress {
  display: block;
  width: 100%;
  height: 2px;
  border-radius: 0 2px 2px 0;
  background: var(--site-loading-gradient);
  transform-origin: left;
}

.site-loading--bar .site-loading__label,
.site-loading--mark .site-loading__label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.site-loading__custom {
  margin-block-start: 1rem;
}

.site-loading--illustrated > .site-loading__placeholder {
  display: flex;
  min-height: 22rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.site-loading__art {
  width: min(100%, clamp(18rem, 46vw, 27rem));
  aspect-ratio: 1;
}

.site-loading__placeholder:not([aria-hidden='true']) .site-loading__art {
  pointer-events: auto;
  touch-action: none;
  cursor: grab;
}

.site-loading__placeholder:not([aria-hidden='true']) .site-loading__art:active {
  cursor: grabbing;
}

.site-loading--illustrated .site-loading__label {
  font-size: 0.95rem;
  letter-spacing: 0.035em;
  opacity: 0.85;
}

.site-loading--photos .site-loading__art {
  width: min(100%, clamp(20rem, 52vw, 32rem));
}

.site-loading--photos > .site-loading__placeholder {
  align-self: center;
  padding-inline: 1rem;
}

.site-loading--photos.site-loading--swap > .site-loading__placeholder[aria-hidden='true'] {
  inset-block: 50% auto;
  transform: translateY(-50%);
}
</style>
