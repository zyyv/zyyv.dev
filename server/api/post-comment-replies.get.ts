import { createError, defineHandler, getQuery } from 'nuxt/server'
import { getCommentConfig } from '../utils/post-comment-auth'
import { loadPostReplies, requireCommentPost } from '../utils/post-discussions'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  const { githubToken } = getCommentConfig(event)
  if (!githubToken) throw createError({ status: 503, message: 'GitHub Discussions is unavailable' })

  const { post, parent, after } = getQuery(event)
  if (
    typeof parent !== 'string' ||
    !parent ||
    parent.length > 256 ||
    typeof after !== 'string' ||
    !after ||
    after.length > 512
  ) {
    throw createError({ status: 400, message: 'Invalid reply page' })
  }

  const { path } = await requireCommentPost(event, post)
  return loadPostReplies(event, githubToken, path, parent, after)
})
