import { execSync } from 'node:child_process'
import { getSiteOrigin, getSitePort } from '@zyyv/ui/site'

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

const SITE_URL = getSiteOrigin('photos', false)
const DEV_API_ORIGIN = process.env.NUXT_DEV_API_ORIGIN?.trim() || SITE_URL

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
]
const devApiProxies = Object.fromEntries(
  devApiProxyPaths.map((path) => [
    path,
    { target: DEV_API_ORIGIN, changeOrigin: true, proxyTimeout: 10_000 },
  ]),
)

export default defineNuxtConfig({
  extends: ['@zyyv/ui'],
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
      isCustomElement: (tag) => tag.startsWith('media-') || tag === 'img-auto-parallax',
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
    public: {
      buildCommit: getBuildCommit(),
      siteUrl: SITE_URL,
      mapboxToken: process.env.NUXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_ACCESS_TOKEN || '',
    },
  },

  css: ['~/styles/main.css'],

  devServer: {
    port: getSitePort('photos'),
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
      '/admin': { redirect: { to: 'https://admin.zyyv.dev', status: 301 } },
      '/admin/**': { redirect: { to: 'https://admin.zyyv.dev', status: 301 } },
    },
    // The gallery reads D1 during SSR, so it is rendered at runtime on the
    // worker instead of being prerendered without bindings.
    prerender: {
      crawlLinks: false,
      routes: [],
      ignore: [/^\/$/, /^\/admin(?:\/|$)/],
    },
  },

  vite: {
    // The default WebGPU WASM exceeds Workers' 25 MiB static asset limit.
    resolve: {
      alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/jspi' },
    },
    optimizeDeps: {
      // Preserve import.meta.url for the depth models and WASM.
      exclude: ['img-auto-parallax', 'onnxruntime-web'],
      include: ['exifr', 'mapbox-gl'],
    },
    build: {
      target: 'esnext',
    },
  },

  app: {
    head: {
      meta: [
        { name: 'keywords', content: 'Chris, Photography, Photos, Portfolio' },
        { property: 'og:site_name', content: 'Chris — Photos' },
      ],
      link: [{ rel: 'icon', type: 'image/webp', href: '/avatar.webp' }],
    },
  },
})
