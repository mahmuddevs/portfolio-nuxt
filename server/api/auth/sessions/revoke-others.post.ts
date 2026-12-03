import { revokeOtherSessions } from '../../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../../utils/client-ip'
import { requireAdmin } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const { user, sessionId } = await requireAdmin(event)

  const revokedCount = await revokeOtherSessions(user._id, sessionId, {
    ip: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  return {
    status: 'success',
    message: 'Signed out from all other devices',
    data: {
      revokedCount,
    },
  }
})
