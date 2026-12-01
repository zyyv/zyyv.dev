import { defineHandler } from 'nuxt/server'
import { clearAdminSession } from '../../utils/admin-auth'

export default defineHandler((event) => {
  clearAdminSession(event)
  return { authenticated: false }
})
