import { PHOTO_REACTIONS } from './shared/constants/photo-reactions'
import processorLightningCSS from '@unocss/processor-lightningcss'
import { symbols } from '@unocss/core'
import {
  defineConfig,
  presetAttributify,
  presetIcons,
  presetWind4,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss'
import type { Theme } from '@unocss/preset-wind4'

export default defineConfig<Theme>({
  presets: [
    presetWind4(),
    presetAttributify(),
    presetIcons({
      extraProperties: {
        display: 'inline-block',
        height: '1.2em',
        width: '1.2em',
        'vertical-align': 'text-bottom',
      },
    }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  processors: [
    processorLightningCSS({
      targets: {
        chrome: 111 << 16,
        safari: 15 << 16,
      },
    }),
  ],
  safelist: PHOTO_REACTIONS.map((reaction) => reaction.icon),
  blocklist: [/^\./u, /^[a-z][\w-]*::/u],
  rules: [
    // Hide scrollbars without affecting scrollability.
    [
      'scroll-none',
      [
        {
          'scrollbar-width': 'none',
          '-ms-overflow-style': 'none',
        },
        {
          [symbols.selector]: (s: string) => `${s}::-webkit-scrollbar`,
          display: 'none',
        } as any,
      ],
    ],
  ],
  shortcuts: [['text-basecolor', 'text-dark-800 dark:text-stone-300']],
  theme: {
    font: {
      dm: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
    },
    animation: {
      keyframes: {
        shape: `{0%, 100% {border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%;transform: translate3d(0, 0, 0) rotateZ(0.01deg);}34% {border-radius: 70% 30% 46% 54% / 30% 29% 71% 70%;transform: translate3d(0, 5px, 0) rotateZ(0.01deg);}50% {transform: translate3d(0, 0, 0) rotateZ(0.01deg);}67% {border-radius: 100% 60% 60% 100% / 100% 100% 60% 60%;transform: translate3d(0, -3px, 0) rotateZ(0.01deg);}}`,
      },
      durations: {
        shape: '5s',
      },
      timingFns: {
        shape: 'linear',
      },
      counts: {
        shape: 'infinite',
      },
    },
  },
})
