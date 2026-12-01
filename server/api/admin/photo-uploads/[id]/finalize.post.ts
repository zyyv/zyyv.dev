import { createError, defineHandler, getRouterParam, readBody } from 'nuxt/server'
import { requireAdmin } from '../../../../utils/admin-auth'
import { useCloudflareBindings } from '../../../../utils/cloudflare'
import {
  deletePhotoUpload,
  MAX_ARTHASH_LENGTH,
  type FinalizePhotoUploadBody,
  PHOTO_UPLOAD_LIMITS,
  photoUploadKeys,
  serializePhotoArthashConfig,
  validatePhotoFilename,
  validateOriginContentType,
  validatePhotoMediaType,
  validatePhotoUploadId,
} from '../../../../utils/photo-upload'
import { getPhotoRow, rowToPhoto } from '../../../../utils/photos'
import { enrichPhotoExif } from '../../../../utils/photo-location'

export default defineHandler(async (event) => {
  await requireAdmin(event)
  const { DB, PHOTOS } = useCloudflareBindings(event)
  const id = validatePhotoUploadId(getRouterParam(event, 'id', { decode: true }))
  const body = await readBody<FinalizePhotoUploadBody>(event)
  const filename = validatePhotoFilename(body.filename)
  const mediaType = validatePhotoMediaType(body.mediaType)
  const originContentType = validateOriginContentType(body.originContentType, mediaType)
  const width = Number(body.width)
  const height = Number(body.height)
  const arthash = body.arthash?.trim()
  const arthashConfig = serializePhotoArthashConfig(body.arthashConfig)

  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw createError({ status: 400, message: '图片尺寸无效' })
  }
  if (!arthash || arthash.length > MAX_ARTHASH_LENGTH) {
    throw createError({ status: 400, message: '无法读取图片 Arthash' })
  }
  if (await getPhotoRow(DB, id)) {
    throw createError({ status: 409, message: '图片记录已存在' })
  }

  const keys = photoUploadKeys(filename, body.compressedContentType, body.thumbnailContentType)
  const [origin, compressed, thumbnail] = await Promise.all([
    PHOTOS.head(keys.originalKey),
    PHOTOS.head(keys.compressedKey),
    PHOTOS.head(keys.thumbnailKey),
  ])
  if (!origin || !compressed || !thumbnail) {
    throw createError({ status: 400, message: '媒体文件尚未完整上传' })
  }
  if (origin.httpMetadata?.contentType !== originContentType) {
    throw createError({ status: 400, message: '原始文件类型校验失败' })
  }
  if (
    origin.size > PHOTO_UPLOAD_LIMITS.origin ||
    compressed.size > PHOTO_UPLOAD_LIMITS.compressed ||
    thumbnail.size > PHOTO_UPLOAD_LIMITS.thumbnail
  ) {
    await deletePhotoUpload(PHOTOS, filename, body.compressedContentType, body.thumbnailContentType)
    throw createError({ status: 413, message: '图片文件超过大小限制' })
  }

  const now = new Date().toISOString()
  const exif = await enrichPhotoExif(body.exif)
  try {
    await DB.prepare(
      `INSERT INTO photos (
        id, filename, media_type, origin_key, origin_size, compressed_key, compressed_size,
        thumbnail_key, thumbnail_size, width, height, arthash, arthash_config_json, is_private,
        exif_json, created_at, modified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        filename,
        mediaType,
        keys.originalKey,
        origin.size,
        keys.compressedKey,
        compressed.size,
        keys.thumbnailKey,
        thumbnail.size,
        width,
        height,
        arthash,
        arthashConfig,
        body.private ? 1 : 0,
        exif ? JSON.stringify(exif) : null,
        now,
        now,
      )
      .run()
  } catch (error) {
    await deletePhotoUpload(
      PHOTOS,
      filename,
      body.compressedContentType,
      body.thumbnailContentType,
    ).catch(() => undefined)
    throw error
  }

  const row = await getPhotoRow(DB, id)
  if (!row) throw createError({ status: 500, message: '图片已上传，但记录读取失败' })
  event.res.status = 201
  return rowToPhoto(row)
})
