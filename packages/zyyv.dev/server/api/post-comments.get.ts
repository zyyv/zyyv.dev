import { createError, defineHandler, getQuery } from 'nuxt/server'
import type { PostCommentsResponse } from '#shared/types/post-comments'
import { getCommentConfig, readCommentSession } from '../utils/post-comment-auth'
import { loadPostDiscussion, requireCommentPost } from '../utils/post-discussions'

export default defineHandler(async (event): Promise<PostCommentsResponse> => {
  event.res.headers.set('Cache-Control', 'no-store')
  const config = getCommentConfig(event)
  if (!config.githubToken) {
    throw createError({ status: 503, message: 'GitHub Discussions is unavailable' })
  }
  const { path } = await requireCommentPost(event, getQuery(event).post)
  const [discussion, session] = await Promise.all([
    loadPostDiscussion(event, config.githubToken, path),
    readCommentSession(event, config),
  ])
  return {
    discussion,
    login: session?.login ?? null,
    canSignIn: Boolean(
      config.clientId &&
      config.clientSecret &&
      config.sessionSecret &&
      event.url.origin === config.origin,
    ),
  }
})
