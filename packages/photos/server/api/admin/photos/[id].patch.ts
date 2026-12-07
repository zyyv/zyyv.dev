import { createError, defineHandler, getRouterParam, readBody } from 'nuxt/server'
import type { PhotoExif } from '#shared/types/photos'
import { serializeArthashConfig } from '#shared/constants/arthash'
import { requireAdmin } from '../../../utils/admin-auth'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import { getPhotoRow, rowToPhoto } from '../../../utils/photos'
import { MAX_ARTHASH_LENGTH } from '../../../utils/photo-upload'

interface UpdatePhotoBody {
  filename?: string
  private?: boolean
  exif?: PhotoExif | null
  arthash?: string
  arthashConfig?: unknown
}

export default defineHandler(async (event) => {
  await requireAdmin(event)
  event.res.headers.set('Cache-Control', 'private, no-store')
  const { DB } = useCloudflareBindings(event)
  const id = getRouterParam(event, 'id', { decode: true })
  if (!id) throw createError({ status: 400, message: '缺少图片 ID' })

  const current = await getPhotoRow(DB, id)
  if (!current) throw createError({ status: 404, message: '图片不存在' })
  const body = await readBody<UpdatePhotoBody>(event)
  const filename = body.filename?.trim() || current.filename
  if (filename.length > 255) throw createError({ status: 400, message: '文件名过长' })
  const isPrivate = typeof body.private === 'boolean' ? Number(body.private) : current.is_private
  const exifJson =
    body.exif === undefined ? current.exif_json : body.exif ? JSON.stringify(body.exif) : null
  const arthash = body.arthash?.trim() || current.arthash
  if (!arthash || arthash.length > MAX_ARTHASH_LENGTH) {
    throw createError({ status: 400, message: 'Arthash 数据无效' })
  }
  const arthashConfigJson =
    body.arthashConfig === undefined
      ? current.arthash_config_json
      : serializeArthashConfig(body.arthashConfig)
  if (body.arthashConfig !== undefined && !arthashConfigJson) {
    throw createError({ status: 400, message: 'Arthash 配置格式不正确' })
  }

  await DB.prepare(
    `UPDATE photos SET
      filename = ?, is_private = ?, exif_json = ?, arthash = ?, arthash_config_json = ?,
      modified_at = ? WHERE id = ?`,
  )
    .bind(filename, isPrivate, exifJson, arthash, arthashConfigJson, new Date().toISOString(), id)
    .run()

  const updated = await getPhotoRow(DB, id)
  if (!updated) throw createError({ status: 500, message: '更新后读取失败' })
  return rowToPhoto(updated)
})
