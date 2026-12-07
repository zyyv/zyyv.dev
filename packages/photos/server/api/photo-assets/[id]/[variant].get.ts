import { createError, defineHandler, getRouterParam } from 'nuxt/server'
import { isAdmin } from '../../../utils/admin-auth'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import { getPhotoRow } from '../../../utils/photos'

export default defineHandler(async (event) => {
  const { DB, PHOTOS } = useCloudflareBindings(event)
  const id = getRouterParam(event, 'id', { decode: true })
  const variant = getRouterParam(event, 'variant', { decode: true })
  if (!id || !variant || !['origin', 'compressed', 'thumbnail'].includes(variant)) {
    throw createError({ status: 404, message: '图片资源不存在' })
  }

  const photo = await getPhotoRow(DB, id)
  if (!photo) throw createError({ status: 404, message: '图片资源不存在' })
  if ((photo.is_private || variant === 'origin') && !(await isAdmin(event))) {
    throw createError({ status: 404, message: '图片资源不存在' })
  }

  const key =
    variant === 'origin'
      ? photo.origin_key
      : variant === 'compressed'
        ? photo.compressed_key
        : photo.thumbnail_key
  const object = await PHOTOS.get(key)
  if (!object) throw createError({ status: 404, message: 'R2 中未找到图片' })

  event.res.headers.set(
    'Content-Type',
    object.httpMetadata?.contentType || 'application/octet-stream',
  )
  event.res.headers.set(
    'Cache-Control',
    variant === 'origin' ? 'private, no-store' : 'public, max-age=31536000, immutable',
  )
  event.res.headers.set('ETag', object.httpEtag)
  return object.body
})
