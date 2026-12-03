import { micromark } from 'micromark'
import { gfm, gfmHtml } from 'micromark-extension-gfm'
import { createError, defineHandler, readBody } from 'nuxt/server'
import { POST_COMMENT_MAX_LENGTH } from '#shared/types/post-comments'
import { getCommentConfig, requireCommentOrigin } from '../utils/post-comment-auth'
import { formatCommentBody } from '../utils/post-comment-body'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  requireCommentOrigin(event, getCommentConfig(event).origin)
  if (Number(event.req.headers.get('content-length')) > 32_000) {
    throw createError({ status: 413, message: 'Comment preview is too long' })
  }
  const { markdown } = (await readBody<{ markdown?: unknown }>(event)) ?? {}
  if (typeof markdown !== 'string' || markdown.length > POST_COMMENT_MAX_LENGTH) {
    throw createError({ status: 400, message: 'Invalid comment preview' })
  }
  const html = micromark(markdown, { extensions: [gfm()], htmlExtensions: [gfmHtml()] })
  return formatCommentBody(html, 'https://github.com/zyyv/zyyv.dev/')
})
