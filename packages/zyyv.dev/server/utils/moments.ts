import { createError } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { Moment, MomentAttachment } from '#shared/types/moment'
import { useCloudflareBindings } from './cloudflare'

interface MomentRow {
  id: string
  body: string
  media: string
  created_at: string
}

const momentId = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/
const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const pageSize = 20
const feedQuery = 'SELECT id, body, media, created_at FROM moments'

function formatMoment(row: MomentRow): Moment {
  return {
    id: row.id,
    body: row.body,
    media: JSON.parse(row.media) as MomentAttachment[],
    createdAt: row.created_at,
  }
}

export async function requireMoment(event: RequestEvent, id: unknown) {
  const notFound = () => createError({ status: 404, message: 'Moment not found' })
  if (typeof id !== 'string' || !momentId.test(id)) throw notFound()
  const { DB } = useCloudflareBindings(event)
  const row = await DB.prepare(`${feedQuery} WHERE id = ?`).bind(id).first<MomentRow>()
  if (!row) throw notFound()
  return formatMoment(row)
}

export async function loadMomentFeed(event: RequestEvent, before: unknown) {
  const { DB } = useCloudflareBindings(event)
  const order = 'ORDER BY created_at DESC, id DESC LIMIT ?'
  let query = DB.prepare(`${feedQuery} ${order}`).bind(pageSize + 1)
  if (before !== undefined) {
    const [date, id, ...extra] = typeof before === 'string' ? before.split('|') : []
    if (!date || !id || extra.length || !isoDate.test(date) || !momentId.test(id)) {
      throw createError({ status: 400, message: 'Invalid moment cursor' })
    }
    query = DB.prepare(`${feedQuery} WHERE (created_at, id) < (?, ?) ${order}`).bind(
      date,
      id,
      pageSize + 1,
    )
  }
  const { results } = await query.all<MomentRow>()
  const last = results[pageSize - 1]
  return {
    moments: results.slice(0, pageSize).map(formatMoment),
    nextCursor: results.length > pageSize && last ? `${last.created_at}|${last.id}` : null,
  }
}
