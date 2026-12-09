import { defineHandler, getQuery } from 'nuxt/server'
import { withMomentPreview } from '../../utils/moment-preview'
import { loadMomentFeed } from '../../utils/moments'

export default defineHandler(async (event) => {
  event.res.headers.set('Cache-Control', 'no-store')
  const feed = await loadMomentFeed(event, getQuery(event).before)
  return { ...feed, moments: feed.moments.map(withMomentPreview) }
})
