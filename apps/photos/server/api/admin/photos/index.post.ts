import { createError, defineHandler } from 'nuxt/server'
import type { PhotoExif } from '#shared/types/photos'
import { requireAdmin } from '../../../utils/admin-auth'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import { processAndStorePhoto } from '../../../utils/photo-processing'
import { getPhotoRow, rowToPhoto } from '../../../utils/photos'
import { enrichPhotoExif } from '../../../utils/photo-location'
import { MAX_ARTHASH_LENGTH, serializePhotoArthashConfig } from '../../../utils/photo-upload'

function parseBoolean(value: string | undefined) {
  return value === 'true' || value === '1'
}

function parseExif(value: string | undefined): PhotoExif | undefined {
  if (!value) return undefined
  try {
    const parsed = JSON.parse(value) as PhotoExif
    return parsed && typeof parsed === 'object' ? parsed : undefined
  } catch {
    throw createError({ status: 400, message: 'EXIF 数据格式不正确' })
  }
}

async function toUploadFile(file: File) {
  return { filename: file.name, type: file.type, data: new Uint8Array(await file.arrayBuffer()) }
}

export default defineHandler(async (event) => {
  await requireAdmin(event)
  const contentLength = Number(event.req.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > 10 * 1024 * 1024) {
    throw createError({
      status: 413,
      message: '旧版 multipart 上传不支持大文件，请刷新管理页后重试',
    })
  }
  const { DB, PHOTOS, IMAGES } = useCloudflareBindings(event)
  const form = await event.req.formData().catch(() => {
    throw createError({ status: 400, message: '上传表单格式不正确' })
  })
  const file = form.get('file')
  const compressed = form.get('compressed')
  const thumbnail = form.get('thumbnail')
  if (!(file instanceof File) || !file.name) {
    throw createError({ status: 400, message: '请选择一张图片' })
  }
  if (
    !(compressed instanceof File) ||
    !compressed.name ||
    !(thumbnail instanceof File) ||
    !thumbnail.name
  ) {
    throw createError({ status: 400, message: '缺少压缩图或缩略图，请刷新管理页后重试' })
  }

  const getField = (name: string) => {
    const field = form.get(name)
    return typeof field === 'string' ? field : undefined
  }

  const arthash = getField('arthash')?.trim()
  const serializedArthashConfig = getField('arthashConfig')
  let arthashConfig: string | null = null
  if (serializedArthashConfig) {
    try {
      arthashConfig = serializePhotoArthashConfig(JSON.parse(serializedArthashConfig))
    } catch {
      throw createError({ status: 400, message: 'Arthash 配置格式不正确' })
    }
  }
  if (!arthash || arthash.length > MAX_ARTHASH_LENGTH) {
    throw createError({ status: 400, message: '无法读取图片 Arthash' })
  }

  const id = crypto.randomUUID()
  const stored = await processAndStorePhoto({
    bucket: PHOTOS,
    images: IMAGES,
    file: await toUploadFile(file),
    compressed: await toUploadFile(compressed),
    thumbnail: await toUploadFile(thumbnail),
    width: Number(getField('width')),
    height: Number(getField('height')),
  })
  const now = new Date().toISOString()
  const exif = await enrichPhotoExif(parseExif(getField('exif')))

  try {
    await DB.prepare(
      `INSERT INTO photos (
        id, filename, origin_key, origin_size, compressed_key, compressed_size,
        thumbnail_key, thumbnail_size, width, height, arthash, arthash_config_json, is_private,
        exif_json, created_at, modified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        stored.filename,
        stored.originalKey,
        stored.originalSize,
        stored.compressedKey,
        stored.compressedSize,
        stored.thumbnailKey,
        stored.thumbnailSize,
        stored.width,
        stored.height,
        arthash,
        arthashConfig,
        parseBoolean(getField('private')) ? 1 : 0,
        exif ? JSON.stringify(exif) : null,
        now,
        now,
      )
      .run()
  } catch (error) {
    await PHOTOS.delete([stored.originalKey, stored.compressedKey, stored.thumbnailKey]).catch(
      () => undefined,
    )
    throw error
  }

  const row = await getPhotoRow(DB, id)
  if (!row) throw createError({ status: 500, message: '图片已上传，但记录读取失败' })
  event.res.status = 201
  return rowToPhoto(row)
})
