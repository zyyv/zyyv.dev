import { defineHandler } from 'nuxt/server'
import { isAdmin } from '../../utils/admin-auth'

export default defineHandler(async (event) => ({ authenticated: await isAdmin(event) }))
