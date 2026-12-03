import type { H3Event } from 'h3'
import { formatSafeUser, requireAdmin } from './session'

export const formatUser = formatSafeUser

export async function requireAdminAuth(event: H3Event) {
  const { user } = await requireAdmin(event)
  return user
}
