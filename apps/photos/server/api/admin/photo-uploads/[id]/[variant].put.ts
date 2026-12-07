import { createError, defineHandler, getQuery, getRouterParam } from 'nuxt/server'
import { requireAdmin } from '../../../../utils/admin-auth'
import { useCloudflareBindings } from '../../../../utils/cloudflare'
import {
  isPhotoUploadVariant,
  PHOTO_UPLOAD_CONTENT_TYPES,
  PHOTO_UPLOAD_LIMITS,
  photoUploadKey,
  validatePhotoFilename,
  validatePhotoUploadId,
} from '../../../../utils/photo-upload'

export default defineHandler(async (event) => {
  await requireAdmin(event)
  const { PHOTOS } = useCloudflareBindings(event)
  validatePhotoUploadId(getRouterParam(event, 'id', { decode: true }))
  const filename = validatePhotoFilename(getQuery(event).filename as string | undefined)
  const variant = getRouterParam(event, 'variant', { decode: true })
  if (!isPhotoUploadVariant(variant)) {
    throw createError({ status: 404, message: '图片变体不存在' })
  }

  const contentType = event.req.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
  const contentLength = Number(event.req.headers.get('content-length'))
  if (!event.req.body) {
    throw createError({ status: 400, message: '图片内容不能为空' })
  }
  if (!contentType || !PHOTO_UPLOAD_CONTENT_TYPES[variant].has(contentType)) {
    throw createError({ status: 415, message: '仅支持 JPEG、PNG 和 WebP 图片' })
  }
  if (!Number.isFinite(contentLength) || contentLength < 1) {
    throw createError({ status: 411, message: '缺少有效的图片大小' })
  }
  if (contentLength > PHOTO_UPLOAD_LIMITS[variant]) {
    throw createError({ status: 413, message: '图片文件超过大小限制' })
  }
  const bytes = await event.req.arrayBuffer()
  if (!bytes.byteLength) {
    throw createError({ status: 400, message: '图片内容不能为空' })
  }
  if (bytes.byteLength > PHOTO_UPLOAD_LIMITS[variant]) {
    throw createError({ status: 413, message: '图片文件超过大小限制' })
  }
  const key = photoUploadKey(filename, variant, contentType)
  if (await PHOTOS.head(key)) {
    throw createError({ status: 409, message: 'R2 中已存在同名图片，请先重命名' })
  }

  try {
    await PHOTOS.put(key, bytes, {
      httpMetadata: {
        contentType,
        cacheControl:
          variant === 'origin' ? 'private, no-store' : 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误'
    console.error('R2 photo upload failed', { filename, variant, message })
    throw createError({ status: 500, message: `R2 上传失败：${message}` })
  }
  return { uploaded: true }
})
