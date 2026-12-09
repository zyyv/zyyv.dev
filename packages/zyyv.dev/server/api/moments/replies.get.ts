import { defineCachedFunction } from 'nitro/cache'
import { createError, defineHandler, getQuery } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import { getCommentConfig } from '../../utils/post-comment-auth'
import { loadMomentReplyPreviews } from '../../utils/post-discussions'

const momentId = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/
const loadPreviews = defineCachedFunction(
  (event: RequestEvent, token: string, ids: string[]) => loadMomentReplyPreviews(event, token, ids),
  {
    name: 'moment-discussion-previews',
    maxAge: 30,
    getKey: (_event, _token, ids) => ids.join(','),
  },
)

export default defineHandler((event) => {
  const { ids: input } = getQuery(event)
  const ids = typeof input === 'string' ? input.split(',') : []
  if (!ids.length || ids.length > 20 || ids.some((id) => !momentId.test(id))) {
    throw createError({ status: 400, message: 'Invalid moment IDs' })
  }

  const { githubToken } = getCommentConfig(event)
  if (!githubToken) return {}
  return loadPreviews(event, githubToken, [...new Set(ids)].sort())
})
