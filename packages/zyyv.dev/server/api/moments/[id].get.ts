import { defineHandler, getRouterParam } from 'nuxt/server'
import { requireMoment } from '../../utils/moments'

export default defineHandler((event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  return requireMoment(event, getRouterParam(event, 'id'))
})
