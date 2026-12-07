import { createError } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { H3Event } from 'nitro/h3'
import type { CloudflareBindings } from '../types/cloudflare'

export function getCloudflareEnv(event: RequestEvent): CloudflareBindings | undefined {
  const request = event.req as H3Event['req']
  const bindings = request.runtime?.cloudflare?.env ?? event.context.photosCloudflareEnv
  return bindings as CloudflareBindings | undefined
}

export function useCloudflareBindings(event: RequestEvent): CloudflareBindings {
  const bindings = getCloudflareEnv(event)

  if (!bindings?.DB) {
    throw createError({
      status: 503,
      message: 'Cloudflare DB binding is required',
    })
  }

  return bindings
}
