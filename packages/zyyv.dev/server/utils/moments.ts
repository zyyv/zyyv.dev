import { parseArthashConfig } from '@zyyv/ui/arthash'
import { getSiteOrigin } from '@zyyv/ui/site'
import { createError } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { Moment, MomentAttachment, MomentFeed } from '#shared/types/moment'
import { momentVisitor, withLocalLikes } from './moment-likes'
import { getCloudflareEnv, useCloudflareBindings } from './cloudflare'
import type { CloudflareBindings } from '../types/cloudflare'
import { imageCdnUrl } from '../../../photos/shared/constants/images'

// Public gallery references only acquire their image metadata after the visibility check.
type StoredAttachment =
  | (MomentAttachment & { photoId?: never })
  | { id: string; type: 'image'; alt: string; photoId: string }

type StoredMoment = Omit<Moment, 'media'> & { media: StoredAttachment[] }

interface MomentPhotoRow {
  id: string
  thumbnail_key: string
  width: number
  height: number
  arthash: string
  arthash_config_json: string | null
}

interface MomentRow {
  id: string
  body: string
  media: string
  created_at: string
  like_count: number
  liked: number
}

export const momentId = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/
const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const pageSize = 20
const feedQuery = `SELECT id, body, media, created_at,
  (SELECT COUNT(*) FROM moment_likes WHERE moment_id = moments.id) AS like_count,
  EXISTS (SELECT 1 FROM moment_likes WHERE moment_id = moments.id AND visitor_id = ?) AS liked
  FROM moments`

function parseMomentCursor(before: unknown) {
  if (before === undefined) return
  const [date, id, ...extra] = typeof before === 'string' ? before.split('|') : []
  if (!date || !id || extra.length || !isoDate.test(date) || !momentId.test(id)) {
    throw createError({ status: 400, message: 'Invalid moment cursor' })
  }
  return [date, id] as const
}

async function fetchPublishedMoments<T>(path: string, before?: string): Promise<T> {
  const url = new URL(path, getSiteOrigin('main', false))
  if (before) url.searchParams.set('before', before)
  const unavailable = () =>
    createError({ status: 502, message: 'Published Moments are unavailable' })
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) }).catch(() => null)
  if (response?.status === 404) throw createError({ status: 404, message: 'Moment not found' })
  if (!response?.ok) throw unavailable()
  return response.json().catch(() => {
    throw unavailable()
  })
}

function formatMoment(row: MomentRow): StoredMoment {
  return {
    id: row.id,
    body: row.body,
    media: JSON.parse(row.media) as StoredAttachment[],
    createdAt: row.created_at,
    likeCount: row.like_count,
    liked: Boolean(row.liked),
  }
}

async function resolveMomentPhotos(
  db: CloudflareBindings['DB'],
  moments: StoredMoment[],
): Promise<Moment[]> {
  const ids = new Set<string>()
  for (const { media } of moments) {
    for (const { photoId } of media) {
      if (photoId) ids.add(photoId)
    }
  }
  const photos: MomentPhotoRow[] = ids.size
    ? (
        await db
          .prepare(`SELECT id, thumbnail_key, width, height, arthash, arthash_config_json FROM photos
          WHERE is_private = 0 AND media_type = 'image' AND id IN (SELECT value FROM json_each(?))`)
          .bind(JSON.stringify([...ids]))
          .all()
      ).results
    : []
  const byId = new Map(
    photos.map((photo) => [
      photo.id,
      {
        thumbnailUrl: imageCdnUrl(photo.thumbnail_key),
        width: photo.width,
        height: photo.height,
        arthash: photo.arthash,
        arthashConfig: parseArthashConfig(photo.arthash_config_json),
      },
    ]),
  )

  return moments.map((moment) => ({
    ...moment,
    media: moment.media.flatMap<MomentAttachment>((attachment) => {
      if (attachment.photoId === undefined) return [attachment]
      const photo = byId.get(attachment.photoId)
      return photo ? [{ ...attachment, ...photo }] : []
    }),
  }))
}

export async function requireMoment(event: RequestEvent, id: unknown) {
  const notFound = () => createError({ status: 404, message: 'Moment not found' })
  if (typeof id !== 'string' || !momentId.test(id)) throw notFound()
  if (import.meta.dev && !getCloudflareEnv(event)?.DB) {
    return withLocalLikes(event, await fetchPublishedMoments<Moment>(`/api/moments/${id}`))
  }
  const { DB } = useCloudflareBindings(event)
  const row = await DB.prepare(`${feedQuery} WHERE id = ?`)
    .bind(momentVisitor(event), id)
    .first<MomentRow>()
  if (!row) throw notFound()
  const [moment] = await resolveMomentPhotos(DB, [formatMoment(row)])
  return moment!
}

export async function loadMomentFeed(event: RequestEvent, before: unknown) {
  const cursor = parseMomentCursor(before)
  if (import.meta.dev && !getCloudflareEnv(event)?.DB) {
    const page = await fetchPublishedMoments<MomentFeed>('/api/moments', cursor?.join('|'))
    return { ...page, moments: page.moments.map((moment) => withLocalLikes(event, moment)) }
  }
  const { DB } = useCloudflareBindings(event)
  const visitor = momentVisitor(event)
  const order = 'ORDER BY created_at DESC, id DESC LIMIT ?'
  const query = cursor
    ? DB.prepare(`${feedQuery} WHERE (created_at, id) < (?, ?) ${order}`).bind(
        visitor,
        ...cursor,
        pageSize + 1,
      )
    : DB.prepare(`${feedQuery} ${order}`).bind(visitor, pageSize + 1)
  const { results } = await query.all<MomentRow>()
  const last = results[pageSize - 1]
  return {
    moments: await resolveMomentPhotos(DB, results.slice(0, pageSize).map(formatMoment)),
    nextCursor: results.length > pageSize && last ? `${last.created_at}|${last.id}` : null,
  }
}
