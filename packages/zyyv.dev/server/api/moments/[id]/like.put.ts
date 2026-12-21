import { createError, defineHandler, getRouterParam, readBody } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { MomentLike } from '#shared/types/moment'
import { getCloudflareEnv, useCloudflareBindings } from '../../../utils/cloudflare'
import { momentVisitor, rememberMomentVisitor, setLocalLike } from '../../../utils/moment-likes'
import { momentId, requireMoment } from '../../../utils/moments'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  if (event.req.headers.get('origin') !== event.url.origin) {
    throw createError({ status: 403, message: 'Invalid request origin' })
  }
  const id = getRouterParam(event, 'id')
  if (!id || !momentId.test(id)) throw createError({ status: 404, message: 'Moment not found' })
  const body = await readBody<{ liked?: unknown }>(event)
  if (typeof body?.liked !== 'boolean') {
    throw createError({ status: 400, message: 'Invalid like state' })
  }
  const visitor = momentVisitor(event) ?? crypto.randomUUID()
  const result =
    import.meta.dev && !getCloudflareEnv(event)?.DB
      ? setLocalLike(await requireMoment(event, id), visitor, body.liked)
      : await saveLike(event, id, visitor, body.liked)
  rememberMomentVisitor(event, visitor)
  return result
})

async function saveLike(
  event: RequestEvent,
  id: string,
  visitor: string,
  liked: boolean,
): Promise<MomentLike> {
  const { DB } = useCloudflareBindings(event)
  const statement = liked
    ? 'INSERT INTO moment_likes (moment_id, visitor_id) SELECT id, ? FROM moments WHERE id = ? ON CONFLICT DO NOTHING'
    : 'DELETE FROM moment_likes WHERE visitor_id = ? AND moment_id = ?'
  const [, result] = await DB.batch<{ like_count: number }>([
    DB.prepare(statement).bind(visitor, id),
    DB.prepare(`SELECT (SELECT COUNT(*) FROM moment_likes WHERE moment_id = moments.id) AS like_count
      FROM moments WHERE id = ?`).bind(id),
  ])
  const row = result?.results[0]
  if (!row) throw createError({ status: 404, message: 'Moment not found' })
  return { liked, likeCount: row.like_count }
}
