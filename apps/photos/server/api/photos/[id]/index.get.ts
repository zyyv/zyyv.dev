import { createError, defineHandler, getRouterParam } from 'nuxt/server'
import type { Photo, PhotoReactionType } from '#shared/types/photos'
import { createEmptyPhotoReactionCounts } from '#shared/constants/photo-reactions'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import { isPhotoReactionType } from '../../../utils/photo-reactions'
import { rowToPhoto } from '../../../utils/photos'
import type { PhotoRow } from '../../../utils/photos'

export default defineHandler(async (event): Promise<Photo> => {
  const photoId = getRouterParam(event, 'id', { decode: true })
  if (!photoId) throw createError({ status: 400, message: '缺少图片 ID' })

  const { DB } = useCloudflareBindings(event)
  const [photoResult, reactionsResult] = await DB.batch([
    DB.prepare('SELECT * FROM photos WHERE id = ?').bind(photoId),
    DB.prepare(
      'SELECT reaction, COUNT(*) AS count FROM photo_reactions WHERE photo_id = ? GROUP BY reaction',
    ).bind(photoId),
  ])

  const row = photoResult.results[0] as unknown as PhotoRow | undefined
  if (!row || row.is_private) {
    throw createError({ status: 404, message: '图片不存在' })
  }

  const counts = createEmptyPhotoReactionCounts()
  for (const reactionRow of reactionsResult.results as unknown as Array<{
    reaction: PhotoReactionType
    count: number
  }>) {
    if (isPhotoReactionType(reactionRow.reaction)) {
      counts[reactionRow.reaction] = Number(reactionRow.count)
    }
  }

  event.res.headers.set('Cache-Control', 'no-store')
  event.res.headers.set('Cloudflare-CDN-Cache-Control', 'no-store')
  event.res.headers.set('Vary', 'Accept-Encoding')

  return rowToPhoto(row, counts)
})
