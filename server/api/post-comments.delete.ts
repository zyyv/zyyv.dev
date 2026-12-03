import { clearSession, defineHandler } from 'nuxt/server'
import {
  commentSessionConfig,
  getCommentConfig,
  requireCommentOrigin,
} from '../utils/post-comment-auth'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  const { origin, sessionSecret } = getCommentConfig(event)
  requireCommentOrigin(event, origin)
  if (sessionSecret) await clearSession(event, commentSessionConfig(origin, sessionSecret))
  return { login: null }
})
