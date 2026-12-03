import { queryCollection } from '@nuxt/content/server'
import { defineHandler } from 'nuxt/server'
import { toPostPreview } from '~/utils/posts'

export default defineHandler(async (event) => {
  const posts = await queryCollection(event, 'posts')
    .select('id', 'path', 'title', 'description', 'date', 'tags', 'lang', 'body')
    .order('date', 'DESC')
    .all()

  return posts.map(toPostPreview)
})
