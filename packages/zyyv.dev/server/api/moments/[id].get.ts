import { defineHandler, getRouterParam } from 'nuxt/server'
import { withMomentPreview } from '../../utils/moment-preview'
import { requireMoment } from '../../utils/moments'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  return withMomentPreview(await requireMoment(event, getRouterParam(event, 'id')))
})
