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

  experimental: {
    defaults: { nuxtLink: { prefetchOn: { interaction: true, visibility: false } } },
    // Route snapshots freeze rendering while async pages resolve; the app
    // drives its own page transitions instead.
    viewTransition: false,
  },

  runtimeConfig: {
    public: {
      buildCommit: getBuildCommit(),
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
      '/fonts/**': { headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
    },
    prerender: {
      crawlLinks: true,
      ignore: [/^\/$/],
      routes: ['/posts', '/projects'],
    },
  },

  vite: {
    plugins: [wgslVitePlugin()],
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
