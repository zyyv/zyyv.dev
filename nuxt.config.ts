import { execSync } from 'node:child_process'
import wgslVitePlugin from '@vgpu/wgsl/loader-vite'

function getBuildCommit() {
  const deploymentCommit =
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.COMMIT_SHA

  if (deploymentCommit) return deploymentCommit

  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return 'local'
  }
}

export default defineNuxtConfig({
  compatibilityDate: '2026-07-10',

  $development: {
    nitro: {
      devProxy: {
        '/api/admin': { target: 'https://zyyv.dev/api/admin', changeOrigin: true },
        '/api/photo-assets': { target: 'https://zyyv.dev/api/photo-assets', changeOrigin: true },
        '/api/photos': { target: 'https://zyyv.dev/api/photos', changeOrigin: true },
      },
    },
  },

  $production: {
    nitro: {
      preset: 'cloudflare_module',
      cloudflare: {
        deployConfig: false,
      },
    },
  },

  modules: ['@nuxt/content', '@unocss/nuxt', '@vueuse/nuxt'],

  hooks: {
    'build:manifest'(manifest) {
      // Preserve preload hints for this page, but fetch optional chunks only on demand.
      for (const resource of Object.values(manifest)) resource.prefetch = false
    },
  },

  vue: {
    compilerOptions: {
      isCustomElement: (tag) => tag.startsWith('media-'),
    },
  },

  experimental: {
    defaults: { nuxtLink: { prefetchOn: { interaction: true, visibility: false } } },
    // Route snapshots freeze rendering while async pages resolve. Keep photo
    // dialog/view transitions local so network waits cannot freeze navigation.
    viewTransition: false,
  },

  runtimeConfig: {
    adminPassword: process.env.NUXT_ADMIN_PASSWORD || '',
    sessionSecret: process.env.NUXT_SESSION_SECRET || '',

    public: {
      buildCommit: getBuildCommit(),
      mapboxToken: process.env.NUXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_ACCESS_TOKEN || '',
    },
  },

  css: ['~/styles/vars.css', '~/styles/fonts.css', '~/styles/prose.css', '~/styles/main.css'],

  devServer: {
    port: 4321,
  },

  devtools: {
    enabled: false,
  },

  typescript: {
    strict: true,
    typeCheck: true,
  },

  content: {
    build: {
      markdown: {
        highlight: {
          theme: {
            default: 'vitesse-light',
            dark: 'vitesse-dark',
          },
        },
        toc: {
          depth: 3,
          searchDepth: 3,
        },
      },
    },
  },

  nitro: {
    compressPublicAssets: true,
    routeRules: {
      '/admin/**': { ssr: false },
      '/fonts/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
    },
    prerender: {
      crawlLinks: true,
      ignore: [/^\/$/, /^\/photos(?:\/|$)/],
      routes: ['/posts', '/projects'],
    },
  },

  vite: {
    plugins: [wgslVitePlugin()],
    optimizeDeps: {
      include: ['exifr'],
    },
    build: {
      target: 'esnext',
    },
    define: {
      'import.meta.env.__BUILD_TIME__': JSON.stringify(new Date().toISOString()),
      __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
    },
  },

  app: {
    pageTransition: {
      name: 'page',
      mode: 'out-in',
    },
    head: {
      htmlAttrs: {
        lang: 'en',
      },
      meta: [
        { charset: 'utf-8' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1.0',
        },
        { name: 'author', content: 'Chris' },
        { name: 'keywords', content: 'Chris, Blog, Portfolio' },
        { name: 'theme-color', content: '#f5f5f5' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:site', content: '@chris_zyyv' },
      ],
      link: [
        { rel: 'icon', type: 'image/webp', href: '/avatar.webp' },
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
