import { createError, defineHandler, getRouterParam } from 'nuxt/server'
import type { PhotoReactionResponse } from '#shared/types/photos'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import {
  getDevelopmentPhotoReactionResponse,
  getPhotoReactionResponse,
  requirePublicPhoto,
} from '../../../utils/photo-reactions'

export default defineHandler(async (event): Promise<PhotoReactionResponse> => {
  const photoId = getRouterParam(event, 'id', { decode: true })
  if (!photoId) throw createError({ status: 400, message: '缺少图片 ID' })

  if (import.meta.dev) return getDevelopmentPhotoReactionResponse(photoId)

  const { DB } = useCloudflareBindings(event)
  await requirePublicPhoto(DB, photoId)
  return getPhotoReactionResponse(DB, photoId)
})
