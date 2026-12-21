import { execSync } from 'node:child_process'
import { getSitePort } from '@zyyv/ui/site'
import { postSyntaxThemes } from './config/post-syntax.ts'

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
  extends: ['@zyyv/ui'],
  compatibilityDate: '2026-07-10',

  $production: {
    nitro: {
      preset: 'cloudflare_module',
      cloudflare: {
        deployConfig: false,
      },
    },
  },

  modules: ['@nuxt/content', '@unocss/nuxt', '@vueuse/nuxt'],

  vue: {
    compilerOptions: {
      isCustomElement: (tag) => tag.startsWith('media-'),
    },
  },

  hooks: {
    'build:manifest'(manifest) {
      // Preserve preload hints for this page, but fetch optional chunks only on demand.
      for (const resource of Object.values(manifest)) resource.prefetch = false
    },
  },

  experimental: {
    defaults: { nuxtLink: { prefetchOn: { interaction: true, visibility: false } } },
    viewTransition: true,
  },

  runtimeConfig: {
    public: {
      buildCommit: getBuildCommit(),
    },
  },

  css: ['~/styles/vars.css', '~/styles/fonts.css', '~/styles/main.css'],

  devServer: {
    port: getSitePort('main'),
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
          theme: postSyntaxThemes,
        },
        toc: {
          depth: 3,
          searchDepth: 3,
        },
      },
    },
  },

  mdc: {
    highlight: {
      // Avoid Nitro bundling Shiki's runtime Oniguruma wrapper as a Wasm module.
      shikiEngine: 'javascript',
    },
  },

  routeRules: {
    '/moment': { redirect: { to: '/moments', status: 301 } },
    '/moment/**': { redirect: { to: '/moments/**', status: 301 } },
    '/moments': { prerender: false, headers: { 'cache-control': 'private, no-store' } },
    '/moments/**': { prerender: false, headers: { 'cache-control': 'private, no-store' } },
  },

  nitro: {
    compressPublicAssets: true,
    prerender: {
      crawlLinks: true,
      failOnError: true,
      routes: ['/', '/posts', '/projects'],
    },
  },

  vite: {
    build: {
      target: 'esnext',
    },
    define: {
      'import.meta.env.__BUILD_TIME__': JSON.stringify(new Date().toISOString()),
      __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
    },
  },

  app: {
    viewTransition: false,
    head: {
      meta: [{ name: 'keywords', content: 'Chris, Blog, Portfolio' }],
    },
  },
})
