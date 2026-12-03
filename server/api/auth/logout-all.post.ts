import { revokeAllForUser } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import { clearSessionCookies } from '../../utils/cookie-util'
import { requireAdmin } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const { user } = await requireAdmin(event)

  // If revocation fails, let error propagate without clearing cookies so UI does not pretend it succeeded
  await revokeAllForUser(
    user._id,
    {
      ip: getClientIp(event),
      userAgent: getUserAgent(event),
    },
    { auditType: 'signout_all' },
  )

  clearSessionCookies(event)

  return {
    status: 'success',
    message: 'Signed out from all devices',
  }
})
