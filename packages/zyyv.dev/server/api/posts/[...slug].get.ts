import { queryCollection } from '@nuxt/content/server'
import { createError, defineHandler, getRouterParam } from 'nuxt/server'
import { calculateReadingTime } from '~/utils/posts'

export default defineHandler(async (event) => {
  const slug = getRouterParam(event, 'slug', { decode: true })?.replace(/\/+$/, '')
  const post = slug && (await queryCollection(event, 'posts').path(`/posts/${slug}`).first())

  if (!post) throw createError({ status: 404, message: 'Post not found' })

  return { post, readingMinutes: calculateReadingTime(post.body) }
})
