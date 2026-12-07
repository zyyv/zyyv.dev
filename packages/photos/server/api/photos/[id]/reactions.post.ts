import { createError, defineHandler, getRouterParam, readBody } from 'nuxt/server'
import type { PhotoReactionResponse, PhotoReactionType } from '#shared/types/photos'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import {
  addDevelopmentPhotoReaction,
  getPhotoReactionResponse,
  getReactionVisitorId,
  isPhotoReactionType,
  requirePublicPhoto,
} from '../../../utils/photo-reactions'

interface ReactionBody {
  reaction?: PhotoReactionType
}

export default defineHandler(async (event): Promise<PhotoReactionResponse> => {
  const photoId = getRouterParam(event, 'id', { decode: true })
  if (!photoId) throw createError({ status: 400, message: '缺少图片 ID' })

  const body = await readBody<ReactionBody>(event)
  if (!isPhotoReactionType(body?.reaction)) {
    throw createError({ status: 400, message: '不支持的图片表情' })
  }

  if (import.meta.dev) return addDevelopmentPhotoReaction(photoId, body.reaction)

  const { DB } = useCloudflareBindings(event)
  await requirePublicPhoto(DB, photoId)
  const visitorId = getReactionVisitorId(event)
  const now = new Date().toISOString()
  await DB.prepare(
    `INSERT INTO photo_reactions (photo_id, visitor_id, reaction, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(photoId, visitorId, body.reaction, now, now)
    .run()

  return getPhotoReactionResponse(DB, photoId)
})
