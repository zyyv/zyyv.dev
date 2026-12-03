<script setup lang="ts">
import { m, useReducedMotion, useScroll, useTransform } from 'motion-v'
import starsPoster from '~/assets/media/stars-poster.webp'
import starsSmall from '~/assets/media/stars-small.mp4'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import user from '~/data/user.json'
import { socialLinks } from '~/utils/socialLinks'

const stage = useTemplateRef<HTMLElement>('stage')
const backgroundVideo = useTemplateRef<HTMLVideoElement>('backgroundVideo')
const reducedMotion = useReducedMotion()
const { scrollY } = useScroll()
const hold = useCssVar('--home-hero-hold', stage)
const collapseRange = computed(() => [0, Math.max(1, Number.parseFloat(hold.value ?? '') || 0)])
const compactness = useTransform(scrollY, collapseRange, [0, 1])

const ready = shallowRef(false)
const inView = useElementVisibility(backgroundVideo, { initialValue: true })
const visibility = useDocumentVisibility()
const motionPreference = usePreferredReducedMotion()
onNuxtReady(() => {
  ready.value = true
})

watchEffect(() => {
  const video = backgroundVideo.value
  if (!video || !ready.value) return

  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (
    !inView.value ||
    visibility.value !== 'visible' ||
    motionPreference.value === 'reduce' ||
    connection?.saveData
  ) {
    video.pause()
    return
  }

  if (!video.getAttribute('src')) {
    video.defaultPlaybackRate = 0.5
    video.playbackRate = 0.5
    video.src = matchMedia('(max-width: 640px)').matches ? starsSmall : '/images/stars.mp4'
  }
  void video.play().catch(() => {})
})
</script>

<template>
  <div ref="stage" class="home-hero-stage">
    <m.section
      class="home-hero"
      aria-labelledby="home-hero-title"
      :style="{ '--hero-compactness': compactness }"
    >
      <video
        ref="backgroundVideo"
        class="home-hero__video"
        :poster="starsPoster"
        preload="none"
        muted
        loop
        playsinline
        aria-hidden="true"
        tabindex="-1"
      />

      <MotionRevealGroup class="home-hero__intro">
        <h1 id="home-hero-title" class="sr-only">{{ user.name }}</h1>

        <div class="home-hero__avatar" data-motion-reveal aria-hidden="true">
          <span class="home-hero__avatar-aura" />
          <span class="home-hero__avatar-orbit" />
          <MeAvatar class="home-hero__avatar-image" placement="hero" />
        </div>

        <div class="home-hero__signature">
          <p class="home-hero__bio" data-motion-reveal>「{{ user.bio }}」</p>
          <nav class="home-hero__socials" aria-label="Social links">
            <a
              v-for="link in socialLinks"
              :key="link.label"
              data-motion-reveal
              :href="link.href"
              :target="link.external ? '_blank' : undefined"
              :rel="link.external ? 'noreferrer' : undefined"
              data-cuelume-hover="tick"
              data-cuelume-toggle="scan"
            >
              <i :class="link.icon" aria-hidden="true" />
              {{ link.label }}
            </a>
          </nav>
        </div>
      </MotionRevealGroup>

      <a
        class="home-hero__scroll"
        href="#recent"
        aria-label="Scroll to articles"
        data-cuelume-hover="tick"
        data-cuelume-toggle="page"
      >
        <m.span
          class="home-hero__scroll-icon"
          :animate="reducedMotion ? { y: 0 } : { y: [0, 4, 0] }"
          :transition="
            reducedMotion ? { duration: 0 } : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
          "
          aria-hidden="true"
        >
          <i class="i-hugeicons:arrow-down-01" />
        </m.span>
      </a>
    </m.section>
  </div>
</template>

<style scoped>
.home-hero-stage::after {
  display: block;
  block-size: var(--home-hero-hold);
  content: '';
}

.home-hero {
  --hero-compactness: 0;
  --hero-tuck: var(--hero-compactness);
  --hero-width: min(var(--home-frame), 100rem);
  --hero-height: max(29rem, calc(100svh - var(--site-header-height) - var(--home-gutter)));
  --hero-height-trim: clamp(1.25rem, 5svh, 3.25rem);
  --hero-inset: clamp(1.25rem, 3.25vw, 3.5rem);

  position: sticky;
  inset-block-start: var(--site-header-height);
  isolation: isolate;
  display: grid;
  width: calc(var(--hero-width) - (var(--hero-width) - var(--home-reading)) * var(--hero-tuck));
  min-height: calc(var(--hero-height) - var(--hero-height-trim) * var(--hero-tuck));
  margin-inline: auto;
  overflow: clip;
  border-radius: 0.5rem;
  background: #090b0c;
  color: #f0eeea;
}

.home-hero__video {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.home-hero::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: linear-gradient(to top, rgb(9 11 12 / 0.78), transparent 75%);
  pointer-events: none;
  content: '';
}

.home-hero__intro {
  display: grid;
  grid-template-rows: 1fr auto 1fr;
  justify-items: center;
  padding: var(--hero-inset);
  text-align: center;
}

.home-hero__avatar {
  position: relative;
  isolation: isolate;
  grid-row: 2;
  width: clamp(5.5rem, 17svh, 9rem);
  aspect-ratio: 1;
}

.home-hero__avatar-aura {
  position: absolute;
  z-index: -2;
  inset: -32%;
  border-radius: 50%;
  background:
    radial-gradient(circle at 35% 30%, rgb(130 157 218 / 0.34), transparent 42%),
    radial-gradient(circle at 68% 70%, rgb(248 113 113 / 0.2), transparent 44%);
  filter: blur(1.1rem);
  opacity: 0.74;
  animation: avatar-breathe 5.5s ease-in-out infinite;
}

.home-hero__avatar-orbit {
  position: absolute;
  z-index: -1;
  inset: -0.7rem;
  border: 1px solid rgb(139 163 221 / 0.5);
  border-radius: 48% 52% 46% 54% / 54% 43% 57% 46%;
  animation: avatar-orbit 11s linear infinite;
}

.home-hero__avatar-orbit::before,
.home-hero__avatar-orbit::after {
  position: absolute;
  border-radius: 50%;
  background: #6f8fcf;
  box-shadow: 0 0 0.8rem rgb(111 143 207 / 0.7);
  content: '';
}

.home-hero__avatar-orbit::before {
  inset: 8% 11% auto auto;
  width: 0.34rem;
  height: 0.34rem;
}

.home-hero__avatar-orbit::after {
  inset: auto auto 13% 5%;
  width: 0.22rem;
  height: 0.22rem;
  background: #f38b8b;
}

.home-hero__avatar-image {
  transition: filter 500ms cubic-bezier(0.16, 1, 0.3, 1);
}

.home-hero__signature {
  grid-row: 3;
  align-self: start;
  min-width: 0;
  margin-top: clamp(1.15rem, 3vh, 1.75rem);
}

.home-hero__bio {
  margin: 0;
  color: #dfdfda;
  font-size: 0.9375rem;
  line-height: 1.5;
  text-wrap: balance;
}

.home-hero__socials {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 clamp(0.625rem, 2.4vw, 1.125rem);
  margin-top: 0.35rem;
}

.home-hero__socials a {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.375rem;
  color: #c1c6c2;
  font-size: 0.8125rem;
  text-decoration: none;
  transition: color 180ms ease;
}

.home-hero__scroll {
  position: absolute;
  inset: auto auto clamp(0.625rem, 2vh, 1.125rem) 50%;
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border-radius: 50%;
  /* background: rgb(9 11 12 / 0.48); */
  color: inherit;
  font-size: 1.25rem;
  text-decoration: none;
  translate: -50% 0;
  transition: background-color 180ms ease;
}

.home-hero__scroll-icon {
  display: inline-flex;
  opacity: 0.32;
}

@media (hover: hover) and (pointer: fine) {
  .home-hero__avatar:hover .home-hero__avatar-image {
    filter: saturate(1.08) contrast(1.03);
  }

  .home-hero__avatar:hover .home-hero__avatar-orbit {
    animation-duration: 5s;
  }

  .home-hero__socials a:hover {
    color: #fff;
  }
}

@keyframes avatar-orbit {
  to {
    transform: rotate(360deg);
  }
}

@keyframes avatar-breathe {
  0%,
  100% {
    opacity: 0.62;
    transform: scale(0.92);
  }

  50% {
    opacity: 0.9;
    transform: scale(1.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-hero-stage::after {
    block-size: 0;
  }

  .home-hero {
    --hero-tuck: 0;

    position: relative;
    inset-block-start: auto;
  }

  .home-hero__avatar-aura,
  .home-hero__avatar-orbit {
    animation: none;
  }

  .home-hero__avatar-image,
  .home-hero__socials a,
  .home-hero__scroll {
    transition: none;
  }
}
</style>
