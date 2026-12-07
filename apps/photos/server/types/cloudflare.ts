/** Secrets configured in the Cloudflare dashboard, not in wrangler.jsonc. */
export interface CloudflareSecrets {
  NUXT_ADMIN_PASSWORD?: string
  NUXT_SESSION_SECRET?: string
}

export type CloudflareBindings = Env & CloudflareSecrets
export type D1DatabaseBinding = Env['DB']
export type R2BucketBinding = Env['PHOTOS']
