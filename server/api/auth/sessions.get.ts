import { listSessions } from '../../services/auth/auth-service'
import { requireAdmin } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const { user, sessionId } = await requireAdmin(event)
  const sessions = await listSessions(user, sessionId)

  return {
    status: 'success',
    message: 'Active sessions retrieved successfully',
    data: {
      sessions,
    },
  }
})
