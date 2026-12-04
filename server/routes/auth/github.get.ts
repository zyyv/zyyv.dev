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
  GITHUB_CLIENT_ID,
  commentSessionConfig,
  getCommentConfig,
} from '../../utils/post-comment-auth'
import { githubGraphql, requireCommentPost } from '../../utils/post-discussions'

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
  const { origin, clientSecret, sessionSecret, githubToken } = getCommentConfig(event)
  if (!clientSecret || !sessionSecret || !githubToken || event.url.origin !== origin) {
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
      client_id: GITHUB_CLIENT_ID,
      redirect_uri: callback,
      scope: 'public_repo offline_access',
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
        client_id: GITHUB_CLIENT_ID,
        client_secret: clientSecret,
        redirect_uri: callback,
        code: query.code,
        code_verifier: data.verifier,
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    const result: {
      access_token?: string
      scope?: string
      expires_in?: number
      error?: string
    } | null = await response.json().catch(() => null)
    const token = result?.access_token
    const scopes = result?.scope?.split(',').map((scope) => scope.trim())
    if (!response.ok || !token || !scopes?.includes('public_repo') || scopes.includes('repo')) {
      const error = result?.error
      console.error(
        JSON.stringify({
          message: 'GitHub OAuth exchange did not return a usable token',
          status: response.status,
          error:
            error === 'incorrect_client_credentials' ||
            error === 'redirect_uri_mismatch' ||
            error === 'bad_verification_code'
              ? error
              : undefined,
          hasToken: Boolean(token),
          hasPublicRepoScope: scopes?.includes('public_repo') ?? false,
          hasRepoScope: scopes?.includes('repo') ?? false,
        }),
      )
      return sendRedirect(event, failed)
    }

    const { viewer } = await githubGraphql<{ viewer: { login: string } }>(
      token,
      'query { viewer { login } }',
    )
    const seconds = Math.min(result?.expires_in ?? 28_800, 28_800)
    await updateSession(event, commentSessionConfig(origin, sessionSecret), {
      token,
      login: viewer.login,
      expiresAt: Date.now() + seconds * 1000,
    })
  } catch (error) {
    console.error(
      JSON.stringify({
        message: 'GitHub OAuth callback failed',
        error: error instanceof Error ? error.name : 'UnknownError',
      }),
    )
    return sendRedirect(event, failed)
  }
  return sendRedirect(event, `${returnTo}#comments`)
})
