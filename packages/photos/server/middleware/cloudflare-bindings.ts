import { defineHandler } from 'nuxt/server'
import { getCloudflareEnv } from '../utils/cloudflare'

export default defineHandler((event) => {
  const bindings = getCloudflareEnv(event)
  // Nuxt forwards the event context to internal SSR fetches.
  if (bindings) event.context.photosCloudflareEnv = bindings
})
