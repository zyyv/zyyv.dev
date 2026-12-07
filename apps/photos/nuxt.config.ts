import { execSync } from 'node:child_process'

function getBuildCommit() {
  const deploymentCommit =
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.COMMIT_SHA

  if (deploymentCommit) return deploymentCommit

  try {
    return execSync('git rev-parse HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return 'local'
  }
}

const SITE_URL = 'https://photos.zyyv.dev'
const MAIN_SITE_URL = 'https://zyyv.dev'
const DEV_API_ORIGIN = process.env.NUXT_DEV_API_ORIGIN || SITE_URL

// Every API route needs D1 / R2. The local dev server has no bindings, so it
// proxies them to the deployed worker. Nitro appends the full request path to
// the target, so the target must be the bare origin. Both the exact path and
// its sub-paths are listed so nested routes never fall through to the local
// (binding-less) handlers.
const devApiProxyPaths = [
  '/api/photos',
  '/api/photos/**',
  '/api/photo-assets/**',
  '/api/photo-reactions/**',
  '/api/admin',
  '/api/admin/**',
]
const devApiProxies = Object.fromEntries(
  devApiProxyPaths.map((path) => [path, { target: DEV_API_ORIGIN, changeOrigin: true }]),
)

export default defineNuxtConfig({
  compatibilityDate: '2026-07-10',

  $development: {
    nitro: {
      devProxy: devApiProxies,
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

  modules: ['@unocss/nuxt', '@vueuse/nuxt'],

  components: [
    // Generic primitives keep their plain names (SuperImage, MotionRevealGroup)
    // instead of being prefixed by their folder.
    { path: '~/components', pathPrefix: false },
  ],

  hooks: {
    'build:manifest'(manifest) {
      // Keep preload hints for the current page, but fetch optional chunks only on demand.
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
    // Route snapshots freeze rendering while async pages resolve. The photo
    // dialog and view-mode transitions stay local so network waits never
    // freeze navigation.
    viewTransition: false,
  },

  runtimeConfig: {
    adminPassword: process.env.NUXT_ADMIN_PASSWORD || '',
    sessionSecret: process.env.NUXT_SESSION_SECRET || '',
    devApiOrigin: DEV_API_ORIGIN,

    public: {
      buildCommit: getBuildCommit(),
      siteUrl: SITE_URL,
      mainSiteUrl: MAIN_SITE_URL,
      mapboxToken: process.env.NUXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_ACCESS_TOKEN || '',
    },
  },

  css: ['~/styles/fonts.css', '~/styles/main.css'],

  devServer: {
    port: 4322,
  },

  devtools: {
    enabled: false,
  },

  typescript: {
    strict: true,
    typeCheck: true,
  },

  nitro: {
    compressPublicAssets: true,
    routeRules: {
      '/admin/**': { ssr: false, headers: { 'Cache-Control': 'no-store' } },
      '/api/admin/**': { headers: { 'Cache-Control': 'private, no-store' } },
      '/fonts/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
    },
    // The gallery reads D1 during SSR, so it is rendered at runtime on the
    // worker instead of being prerendered without bindings. Admin is
    // client-only and must never be crawled.
    prerender: {
      crawlLinks: false,
      routes: [],
      ignore: [/^\/$/, /^\/admin(?:\/|$)/],
    },
  },

  vite: {
    optimizeDeps: {
      include: ['exifr', 'mapbox-gl'],
    },
    build: {
      target: 'esnext',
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
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
        { name: 'author', content: 'Chris' },
        { name: 'keywords', content: 'Chris, Photography, Photos, Portfolio' },
        { name: 'theme-color', content: '#f5f5f5' },
        { property: 'og:site_name', content: 'Chris — Photos' },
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
