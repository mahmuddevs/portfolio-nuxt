import { changePasswordSchema } from '../../schemas/auth.schema'
import { changePassword } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import { setSessionCookies } from '../../utils/cookie-util'
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from '../../utils/rate-limit'
import { requireAdmin } from '../../utils/session'
import { validateBody } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  const { user } = await requireAdmin(event)
  const data = await validateBody(event, changePasswordSchema)

  const ip = getClientIp(event)
  const userAgent = getUserAgent(event)

  // Wrong current passwords count against the same sign-in rate limits (§4.6)
  const rate = checkLoginRateLimit(user.email, ip)
  if (!rate.allowed) {
    setResponseHeader(event, 'Retry-After', rate.retryAfterSec)
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many failed attempts. Please try again later.',
      data: { message: 'Too many failed attempts. Please try again later.' },
    })
  }

  const result = await changePassword(
    user,
    data.currentPassword,
    data.newPassword,
    { ip, userAgent },
  )

  if (!result.ok) {
    recordLoginFailure(user.email, ip)
    throw createError({
      statusCode: 400,
      statusMessage: 'Current password is incorrect.',
      data: { message: 'Current password is incorrect.' },
    })
  }

  clearLoginFailures(user.email, ip)

  setSessionCookies(event, {
    accessToken: result.session.accessToken,
    refreshToken: result.session.refreshToken,
    refreshMaxAgeSec: result.session.refreshMaxAgeSec,
  })

  return {
    status: 'success',
    message: 'Password changed successfully. All other devices have been signed out.',
    data: {
      sessionId: result.session.sessionId,
      accessExpiresAt: result.session.accessExpiresAt,
    },
  }
})
