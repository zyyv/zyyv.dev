import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  $meta: { name: 'site-ui' },

  modules: [
    (_options, nuxt) => {
      if (!nuxt.options.dev) return

      nuxt.hook('pages:extend', (pages) => {
        pages.push({
          name: 'debug',
          path: '/debug',
          file: fileURLToPath(new URL('./app/debug/DebugPage.vue', import.meta.url)),
        })
      })
    },
  ],

  css: [
    fileURLToPath(new URL('./app/styles/fonts.css', import.meta.url)),
    fileURLToPath(new URL('./app/styles/site.css', import.meta.url)),
  ],

  nitro: {
    routeRules: {
      '/fonts/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
    },
  },

  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
        { name: 'author', content: 'Chris' },
        { name: 'theme-color', content: '#f5f5f5' },
      ],
      link: [
        {
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          href: '/fonts/dm-sans-latin-wght-normal-9fea608a947e.woff2',
          crossorigin: '',
        },
      ],
      script: [
        {
          innerHTML:
            "const mode=localStorage.getItem('vueuse-color-scheme')||'auto';const dark=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',mode==='dark'||(mode==='auto'&&dark));",
        },
      ],
    },
  },
})
