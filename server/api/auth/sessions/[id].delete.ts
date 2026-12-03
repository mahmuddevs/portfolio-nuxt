import { sessionIdSchema } from '../../../schemas/auth.schema'
import { revokeSessionForUser } from '../../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../../utils/client-ip'
import { requireAdmin } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const { user, sessionId } = await requireAdmin(event)
  const rawId = getRouterParam(event, 'id')
  const parsed = sessionIdSchema.safeParse(rawId)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid session ID.',
      data: { message: 'Invalid session ID.' },
    })
  }

  const result = await revokeSessionForUser(user._id, parsed.data, sessionId, {
    ip: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  if (!result.ok) {
    if (result.reason === 'current_session') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Use Sign Out to end your current session.',
        data: { message: 'Use Sign Out to end your current session.' },
      })
    }
    throw createError({
      statusCode: 404,
      statusMessage: 'Session not found.',
      data: { message: 'Session not found.' },
    })
  }

  return {
    status: 'success',
    message: 'Session revoked successfully',
  }
})
