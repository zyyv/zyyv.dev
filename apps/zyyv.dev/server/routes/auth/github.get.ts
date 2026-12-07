import {
  createError,
  defineHandler,
  getCookie,
  getQuery,
  getSession,
  clearSession,
  sendRedirect,
  updateSession,
} from 'nuxt/server'
import type { SessionConfig } from 'nuxt/server'
import {
  COMMENT_SESSION_DURATION,
  commentSessionConfig,
  getCommentConfig,
} from '../../utils/post-comment-auth'
import {
  COMMENT_REPOSITORY_ID,
  githubGraphql,
  requireCommentPost,
} from '../../utils/post-discussions'

interface PendingAuthorization {
  [key: string]: unknown
  state?: string
  verifier?: string
  path?: string
}

const OAUTH_COOKIE = 'zyyv_comments_oauth'

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  event.res.headers.set('Referrer-Policy', 'no-referrer')
  const { origin, clientId, clientSecret, sessionSecret, githubToken } = getCommentConfig(event)
  if (!clientId || !clientSecret || !sessionSecret || !githubToken || event.url.origin !== origin) {
    throw createError({ status: 503, message: 'GitHub comments sign-in is unavailable' })
  }
  const callback = `${origin}/auth/github`
  const pending: SessionConfig = {
    name: OAUTH_COOKIE,
    password: sessionSecret,
    maxAge: 600,
    cookie: { path: '/auth/github', secure: origin.startsWith('https:'), sameSite: 'lax' },
  }
  const query = getQuery(event)

  if (typeof query.post === 'string') {
    const post = await requireCommentPost(event, query.post)
    const state = crypto.randomUUID()
    const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)))
    const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
    await updateSession<PendingAuthorization>(event, pending, { state, verifier, path: post.path })
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callback,
      state,
      code_challenge: base64Url(new Uint8Array(challenge)),
      code_challenge_method: 'S256',
    })
    return sendRedirect(event, `https://github.com/login/oauth/authorize?${params}`)
  }

  if (!getCookie(event, OAUTH_COOKIE)) {
    throw createError({ status: 400, message: 'GitHub sign-in has expired' })
  }
  const { data } = await getSession<PendingAuthorization>(event, pending)
  if (!data.path || !data.verifier || !data.state || query.state !== data.state) {
    throw createError({ status: 400, message: 'Invalid GitHub sign-in state' })
  }
  await clearSession(event, pending)
  const returnTo = data.path.split('/').map(encodeURIComponent).join('/')
  const failed = `${returnTo}?comment_auth=failed#comments`
  if (typeof query.code !== 'string') return sendRedirect(event, failed)

  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callback,
        code: query.code,
        code_verifier: data.verifier,
        repository_id: COMMENT_REPOSITORY_ID,
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'manual',
    })
    if (!response.ok) return sendRedirect(event, failed)
    const result: {
      access_token?: string
      scope?: string
      expires_in?: number
    } = await response.json()
    const { access_token: token, scope, expires_in: expiresIn } = result
    if (
      !token?.startsWith('ghu_') ||
      scope !== '' ||
      typeof expiresIn !== 'number' ||
      !Number.isFinite(expiresIn) ||
      expiresIn <= 0
    ) {
      return sendRedirect(event, failed)
    }

    const { viewer } = await githubGraphql<{ viewer: { login: string } }>(
      token,
      'query { viewer { login } }',
    )
    const seconds = Math.min(expiresIn, COMMENT_SESSION_DURATION)
    await updateSession(event, commentSessionConfig(origin, sessionSecret), {
      clientId,
      token,
      login: viewer.login,
      expiresAt: Date.now() + seconds * 1000,
    })
  } catch {
    return sendRedirect(event, failed)
  }
  return sendRedirect(event, `${returnTo}#comments`)
})
