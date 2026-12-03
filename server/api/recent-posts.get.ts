import { queryCollection } from '@nuxt/content/server'
import { defineHandler } from 'nuxt/server'

export default defineHandler((event) =>
  queryCollection(event, 'posts')
    .order('date', 'DESC')
    .limit(3)
    .select('path', 'title', 'description', 'date', 'lang')
    .all(),
)
