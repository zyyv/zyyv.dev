import { clearSession, createError, defineHandler, readBody } from 'nuxt/server'
import { POST_COMMENT_MAX_LENGTH } from '#shared/types/post-comments'
import {
  commentSessionConfig,
  getCommentConfig,
  readCommentSession,
  requireCommentOrigin,
} from '../utils/post-comment-auth'
import {
  addPostComment,
  ensurePostDiscussion,
  requireCommentPost,
  resolvePostReply,
} from '../utils/post-discussions'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  const config = getCommentConfig(event)
  requireCommentOrigin(event, config.origin)
  const { githubToken, sessionSecret } = config
  if (!githubToken || !sessionSecret)
    throw createError({ status: 503, message: 'Comments unavailable' })

  const session = await readCommentSession(event, config)
  if (!session) throw createError({ status: 401, message: 'Sign in with GitHub to comment' })

  if (!event.req.headers.get('content-type')?.match(/^application\/json(?:;|$)/i)) {
    throw createError({ status: 415, message: 'Expected a JSON comment' })
  }
  if (Number(event.req.headers.get('content-length')) > 32_000) {
    throw createError({ status: 413, message: 'Comment is too long' })
  }
  const request = await readBody<{ post?: unknown; body?: unknown; replyTo?: unknown }>(event)
  const body = typeof request?.body === 'string' ? request.body.trim() : ''
  if (!body || body.length > POST_COMMENT_MAX_LENGTH) {
    throw createError({ status: 400, message: 'Invalid comment length' })
  }
  const replyTo = request?.replyTo
  if (replyTo !== undefined && (typeof replyTo !== 'string' || !replyTo || replyTo.length > 256)) {
    throw createError({ status: 400, message: 'Invalid reply target' })
  }
  const post = await requireCommentPost(event, request?.post)

  let discussionId: string
  let reply: Awaited<ReturnType<typeof resolvePostReply>> | undefined
  try {
    if (replyTo) reply = await resolvePostReply(event, githubToken, post.path, replyTo)
    discussionId = reply?.discussionId ?? (await ensurePostDiscussion(event, githubToken, post))
  } catch (error) {
    if (
      error instanceof Error &&
      'statusCode' in error &&
      [401, 403].includes(Number(error.statusCode))
    ) {
      throw createError({ status: 502, message: 'GitHub Discussions is unavailable' })
    }
    throw error
  }
  try {
    const content = reply?.reference ? `${reply.reference}\n\n${body}` : body
    return await addPostComment(session.token, discussionId, content, reply?.threadId)
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error && error.statusCode === 401) {
      await clearSession(event, commentSessionConfig(config.origin, sessionSecret))
    }
    throw error
  }
})
