import { createError, defineHandler, getRouterParam } from 'nuxt/server'
import { requireAdmin } from '../../../utils/admin-auth'
import { useCloudflareBindings } from '../../../utils/cloudflare'
import { getPhotoRow } from '../../../utils/photos'

export default defineHandler(async (event) => {
  await requireAdmin(event)
  const { DB, PHOTOS } = useCloudflareBindings(event)
  const id = getRouterParam(event, 'id', { decode: true })
  if (!id) throw createError({ status: 400, message: '缺少图片 ID' })

  const photo = await getPhotoRow(DB, id)
  if (!photo) throw createError({ status: 404, message: '图片不存在' })

  await PHOTOS.delete([photo.origin_key, photo.compressed_key, photo.thumbnail_key])
  await DB.prepare('DELETE FROM photos WHERE id = ?').bind(id).run()
  event.res.status = 204
  return null
})
