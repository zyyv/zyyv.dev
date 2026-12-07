import { createError, defineHandler, readBody } from 'nuxt/server'
import { createAdminSession } from '../../utils/admin-auth'

export default defineHandler(async (event) => {
  const body = await readBody<{ password?: string }>(event)
  if (!body?.password) throw createError({ status: 400, message: '请输入密码' })
  await createAdminSession(event, body.password)
  return { authenticated: true }
})
