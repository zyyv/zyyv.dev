import { createError, getCookie, getSession } from 'nuxt/server'
import type { RequestEvent, SessionConfig } from 'nuxt/server'
import { getCloudflareEnv } from './cloudflare'

const SESSION_COOKIE = 'zyyv_comments'
export const COMMENT_SESSION_DURATION = 60 * 60 * 8
export const SITE_ORIGIN = 'https://zyyv.dev'

interface CommentSession {
  [key: string]: unknown
  clientId: string
  login: string
  token: string
  expiresAt: number
}

export function getCommentConfig(event: RequestEvent) {
  const env = getCloudflareEnv(event)
  const clientId = env?.NUXT_GITHUB_APP_CLIENT_ID || process.env.NUXT_GITHUB_APP_CLIENT_ID
  const clientSecret =
    env?.NUXT_GITHUB_APP_CLIENT_SECRET || process.env.NUXT_GITHUB_APP_CLIENT_SECRET
  const sessionSecret = env?.NUXT_SESSION_SECRET || process.env.NUXT_SESSION_SECRET
  const githubToken = env?.NUXT_GITHUB_TOKEN || process.env.NUXT_GITHUB_TOKEN
  const origin =
    import.meta.dev && event.url.origin === 'http://localhost:4321' ? event.url.origin : SITE_ORIGIN

  return {
    origin,
    githubToken,
    clientId,
    clientSecret,
    sessionSecret: sessionSecret && sessionSecret.length >= 32 ? sessionSecret : undefined,
  }
}

export function commentSessionConfig(origin: string, password: string): SessionConfig {
  return {
    name: SESSION_COOKIE,
    password,
    maxAge: COMMENT_SESSION_DURATION,
    cookie: {
      path: '/api/post-comments',
      sameSite: 'strict',
      secure: origin.startsWith('https:'),
    },
  }
}

export async function readCommentSession(
  event: RequestEvent,
  config: ReturnType<typeof getCommentConfig>,
) {
  if (!config.clientId || !config.sessionSecret || !getCookie(event, SESSION_COOKIE)) return null

  const session = await getSession<Partial<CommentSession>>(
    event,
    commentSessionConfig(config.origin, config.sessionSecret),
  )
  const { clientId, login, token, expiresAt } = session.data
  if (clientId !== config.clientId || !login || !token || !expiresAt || expiresAt <= Date.now()) {
    return null
  }
  return { login, token }
}

export function requireCommentOrigin(event: RequestEvent, origin: string) {
  if (event.req.headers.get('origin') !== origin) {
    throw createError({ status: 403, message: 'Invalid request origin' })
  }
}
