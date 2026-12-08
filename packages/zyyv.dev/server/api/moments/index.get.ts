import { defineHandler, getQuery } from 'nuxt/server'
import { loadMomentFeed } from '../../utils/moments'

export default defineHandler((event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  return loadMomentFeed(event, getQuery(event).before)
})
