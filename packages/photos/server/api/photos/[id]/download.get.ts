import { createError, defineHandler, getQuery, getRouterParam } from 'nuxt/server'
import type { PhotoPreviewVariant } from '#shared/types/photos'
import { getPhotoDownloadFilename } from '#shared/utils/photo-download'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import { getPhotoRow } from '../../../utils/photos'

const downloadVariants = new Set<PhotoPreviewVariant>([
  'origin',
  'compressed',
  'thumbnail',
  'arthash',
])

function getDownloadVariant(value: unknown): PhotoPreviewVariant {
  if (value === undefined) return 'origin'
  if (typeof value !== 'string' || !downloadVariants.has(value as PhotoPreviewVariant)) {
    throw createError({ status: 400, message: '不支持的图片版本' })
  }
  return value as PhotoPreviewVariant
}

export default defineHandler(async (event) => {
  const photoId = getRouterParam(event, 'id', { decode: true })
  if (!photoId) throw createError({ status: 400, message: '缺少图片 ID' })

  const { DB, PHOTOS } = useCloudflareBindings(event)
  const photo = await getPhotoRow(DB, photoId)
  if (!photo || photo.is_private) {
    throw createError({ status: 404, message: '图片不存在' })
  }

  const variant = getDownloadVariant(getQuery(event).variant)
  const filename = getPhotoDownloadFilename(photo.filename, variant)
  const fallbackBaseFilename = `photo-${photo.id}${photo.filename.match(/\.[a-z0-9]{1,8}$/iu)?.[0] ?? ''}`
  const fallbackFilename = getPhotoDownloadFilename(fallbackBaseFilename, variant)
  const encodedFilename = encodeURIComponent(filename)
  event.res.headers.set('Cache-Control', 'private, no-store')
  event.res.headers.set(
    'Content-Disposition',
    `attachment; filename="${fallbackFilename}"; filename*=UTF-8''${encodedFilename}`,
  )

  if (variant === 'arthash') {
    const arthash = photo.arthash
    event.res.headers.set('Content-Length', String(new TextEncoder().encode(arthash).byteLength))
    event.res.headers.set('Content-Type', 'text/plain; charset=utf-8')

    return arthash
  }

  const objectKey =
    variant === 'compressed'
      ? photo.compressed_key
      : variant === 'thumbnail'
        ? photo.thumbnail_key
        : photo.origin_key
  const object = await PHOTOS.get(objectKey)
  if (!object) throw createError({ status: 404, message: 'R2 中未找到图片' })

  event.res.headers.set('Content-Length', String(object.size))
  event.res.headers.set(
    'Content-Type',
    object.httpMetadata?.contentType || 'application/octet-stream',
  )
  event.res.headers.set('ETag', object.httpEtag)

  return object.body
})
