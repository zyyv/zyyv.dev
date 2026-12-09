<script setup lang="ts">
import { domAnimation, LazyMotion } from 'motion-v'
import FooterWordmark from '~/components/FooterWordmark.vue'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import { socialLinks } from '~/utils/socialLinks'

const config = useRuntimeConfig()
const route = useRoute()
const footer = useTemplateRef<HTMLElement>('footer')
const backToTopSlot = useTemplateRef<HTMLElement>('backToTopSlot')
const backToTopButton = useTemplateRef<HTMLButtonElement>('backToTopButton')
const year = new Date().getFullYear()
const isHome = computed(() => route.path === '/')
const commitHash = computed(() => String(config.public.buildCommit || 'local'))
const shortCommit = computed(() =>
  commitHash.value === 'local' ? 'local' : commitHash.value.slice(0, 7),
)
const commitUrl = computed(() =>
  commitHash.value === 'local'
    ? 'https://github.com/zyyv/zyyv.dev'
    : `https://github.com/zyyv/zyyv.dev/commit/${commitHash.value}`,
)
const { stats } = useSiteStats()
const totalVisits = computed(() => stats.value.totalVisits?.toLocaleString('en-US') ?? '—')
const onlineVisitors = computed(() => stats.value.onlineVisitors?.toLocaleString('en-US') ?? '—')
const isPresenceConnected = computed(() => stats.value.onlineVisitors !== null)

const { y: scrollY } = useWindowScroll()
const reducedMotion = usePreferredReducedMotion()
const canDockBackToTop = shallowRef(true)
const isBackToTopFloating = computed(() => scrollY.value > 480 && !canDockBackToTop.value)
const { width: backToTopWidth, height: backToTopHeight } = useElementSize(
  backToTopButton,
  undefined,
  { box: 'border-box' },
)
const backToTopSlotStyle = computed(() =>
  isBackToTopFloating.value
    ? { width: `${backToTopWidth.value}px`, height: `${backToTopHeight.value}px` }
    : undefined,
)

useIntersectionObserver(
  backToTopSlot,
  ([entry]) => {
    if (entry?.rootBounds) {
      canDockBackToTop.value = entry.boundingClientRect.bottom <= entry.rootBounds.bottom
    }
  },
  { rootMargin: '0px 0px -12px 0px', threshold: 1 },
)

function backToTop() {
  window.scrollTo({ top: 0, behavior: reducedMotion.value === 'reduce' ? 'instant' : 'smooth' })
}
</script>

<template>
  <footer
    ref="footer"
    class="site-footer"
    :class="{ 'site-footer--home': isHome, 'site-footer--floating': isBackToTopFloating }"
  >
    <LazyMotion :features="domAnimation">
      <FooterWordmark
        class="site-footer__wordmark"
        text="Chris"
        :pointer-target="footer"
        aria-hidden="true"
      />
    </LazyMotion>

    <MotionRevealGroup as="p" class="site-footer__statement">
      <span data-motion-reveal>You found the edge</span>
      <span data-motion-reveal>of the page. Nothing fell off.</span>
    </MotionRevealGroup>

    <MotionRevealGroup as="div" :delay="0.3" class="site-footer__base">
      <div class="site-footer__identity">
        <p data-motion-reveal>© {{ year }} Chris</p>
        <dl data-motion-reveal class="site-footer__stats" aria-label="Site activity">
          <div>
            <dt class="site-footer__online-label">
              <StatusDot :active="isPresenceConnected" pulse />
              Online
            </dt>
            <dd>{{ onlineVisitors }}</dd>
            <dt>/</dt>
            <dd>{{ totalVisits }}</dd>
            <dt>Visits</dt>
          </div>
        </dl>
        <nav class="site-footer__links" aria-label="Social links">
          <a
            v-for="link in socialLinks"
            :key="link.label"
            data-motion-reveal
            :href="link.href"
            :target="link.external ? '_blank' : undefined"
            :rel="link.external ? 'noreferrer' : undefined"
            data-cuelume-hover="tick"
          >
            {{ link.label }}
          </a>
        </nav>
      </div>

      <div class="site-footer__actions">
        <a
          data-motion-reveal
          :href="commitUrl"
          target="_blank"
          rel="noreferrer"
          :title="`Open commit ${commitHash}`"
          data-cuelume-hover="tick"
        >
          <span>Last dispatch</span>
          <code>{{ shortCommit }}</code>
        </a>

        <div ref="backToTopSlot" class="flex flex-none" :style="backToTopSlotStyle">
          <button
            ref="backToTopButton"
            type="button"
            class="whitespace-nowrap"
            :class="{ 'site-footer__top--floating': isBackToTopFloating }"
            data-cuelume-hover="tick"
            data-cuelume-toggle="droplet"
            @click="backToTop"
          >
            <span>Back to top</span>
            <i class="i-hugeicons:arrow-up-01" aria-hidden="true" />
          </button>
        </div>
      </div>
    </MotionRevealGroup>
  </footer>
</template>

<style scoped>
.site-footer {
  position: relative;
  isolation: isolate;
  width: 100%;
  padding: clamp(2.5rem, 3vw, 3rem) clamp(1rem, 4vw, 4rem) clamp(1rem, 1.5vw, 3rem);
  border-top: 1px dashed color-mix(in srgb, currentColor 10%, transparent);
  color: inherit;
  font-family: 'DM Sans', sans-serif;
}

.site-footer--floating {
  z-index: 4;
}

.site-footer__base {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  font-size: 0.68rem;
  line-height: 1.2;
  text-transform: uppercase;
}

.site-footer__base p,
.site-footer__statement {
  margin: 0;
}

.site-footer > .site-footer__wordmark {
  position: absolute;
  z-index: -1;
  inset: 0;
  height: 100%;
  max-height: none;
  opacity: 0.45;
  pointer-events: none;
}

.site-footer__statement {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3em;
  margin: clamp(2.5rem, 2vw, 4rem) 0 clamp(3rem, 5vw, 4.5rem);
  font-size: clamp(1.15rem, 2.2vw, 1.7rem);
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.site-footer__statement span {
  display: block;
}

.site-footer__statement span:last-child {
  color: color-mix(in srgb, currentColor 46%, transparent);
}

.site-footer--home .site-footer__statement {
  margin: clamp(2.75rem, 5vw, 4.5rem) 0 clamp(3.25rem, 6vw, 5rem);
  font-size: clamp(2.1rem, 5vw, 5.25rem);
  line-height: 0.92;
  letter-spacing: -0.065em;
}

.site-footer--home .site-footer__statement span:last-child {
  margin-left: auto;
}

.site-footer__base {
  align-items: end;
  padding-top: 1rem;
  border-top: 1px solid color-mix(in srgb, currentColor 16%, transparent);
}

.site-footer__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(1.25rem, 3vw, 3rem);
}

.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem clamp(0.85rem, 1.8vw, 1.5rem);
}

.site-footer__stats {
  display: flex;
  gap: 0.5rem clamp(0.9rem, 1.8vw, 1.5rem);
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.site-footer__stats div {
  display: flex;
  gap: 0.35rem;
}

.site-footer__stats dt,
.site-footer__stats dd {
  margin: 0;
}

.site-footer__stats dt {
  color: color-mix(in srgb, currentColor 48%, transparent);
}

.site-footer__online-label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.site-footer__links a {
  color: inherit;
  text-decoration: none;
  transition:
    opacity 240ms ease,
    transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

@media (hover: hover) and (pointer: fine) {
  .site-footer__links a:hover {
    opacity: 0.5;
    transform: translateY(-1px);
  }
}

.site-footer__links a:active {
  transform: translateY(1px);
}

.site-footer__identity {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem clamp(1rem, 2.5vw, 2rem);
}

.site-footer__actions a,
.site-footer__actions button {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  /* padding: 0 0 0.2rem; */
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
  transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.site-footer__actions .site-footer__top--floating {
  position: fixed;
  /* Match the observer's bottom inset so the button can settle into its slot. */
  inset-block-end: 12px;
}

.site-footer__actions a::after,
.site-footer__actions button::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background: currentColor;
  content: '';
  transform: scaleX(0);
  transform-origin: right center;
  transition: transform 420ms cubic-bezier(0.16, 1, 0.3, 1);
}

.site-footer__actions code {
  font-family: inherit;
  font-size: inherit;
  opacity: 0.48;
}

@media (hover: hover) and (pointer: fine) {
  .site-footer__actions a:hover,
  .site-footer__actions button:hover {
    transform: translateY(-1px);
  }

  .site-footer__actions a:hover::after,
  .site-footer__actions button:hover::after {
    transform: scaleX(1);
    transform-origin: left center;
  }
}

.site-footer__actions a:active,
.site-footer__actions button:active {
  transform: translateY(1px);
}

@media (max-width: 767.9px) {
  .site-footer {
    padding: 2rem 1rem max(1.25rem, env(safe-area-inset-bottom));
  }

  .site-footer:not(.site-footer--home) {
    padding-bottom: max(4.25rem, calc(env(safe-area-inset-bottom) + 3.5rem));
  }

  .site-footer__statement {
    margin: 1.75rem 0 2.5rem;
    font-size: 1.1rem;
    line-height: 1.2;
  }

  .site-footer--home .site-footer__statement {
    margin: 1.75rem 0 2.75rem;
    font-size: clamp(2.35rem, 11.5vw, 4rem);
    line-height: 0.92;
  }

  .site-footer--home .site-footer__statement span:last-child {
    margin-left: 0;
  }

  .site-footer__base {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
    padding-top: 1.25rem;
  }

  .site-footer__actions {
    justify-content: space-between;
    gap: 1.5rem;
  }

  .site-footer__actions a span,
  .site-footer__actions button span {
    display: inline;
  }

  .site-footer__identity {
    gap: 0.9rem 0.75rem;
  }

  .site-footer__identity > p {
    flex-basis: 100%;
  }

  .site-footer__links {
    justify-content: flex-end;
    gap: 0.45rem clamp(0.55rem, 3vw, 0.85rem);
    margin-inline-start: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-footer__actions a,
  .site-footer__actions button,
  .site-footer__actions a::after,
  .site-footer__actions button::after,
  .site-footer__links a {
    transition: none;
  }
}
</style>
