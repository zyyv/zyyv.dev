import { createError, defineHandler } from 'nuxt/server'

export default defineHandler(async (event) => {
  if (import.meta.preset !== 'cloudflare-module') throw createError({ status: 404 })

  // Nuxt Content's internal fetch can reach this route without the original Worker request.
  const { env } = await import('cloudflare:workers')
  return env.ASSETS.fetch(new URL('/dump.posts.sql', event.url))
})
