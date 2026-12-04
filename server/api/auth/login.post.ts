import { signInSchema } from '../../schemas/auth.schema'
import { recordAuthEvent } from '../../services/auth/audit'
import { signIn, startSession } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import { setSessionCookies } from '../../utils/cookie-util'
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from '../../utils/rate-limit'
import { formatSafeUser } from '../../utils/session'
import { validateBody } from '../../utils/validation'
import { safeRedirect } from '../../../shared/utils/redirect'

export default defineEventHandler(async (event) => {
  const { email, password, redirect } = await validateBody(event, signInSchema)
  const ip = getClientIp(event)
  const userAgent = getUserAgent(event)

  // Rate-limit check before any DB or bcrypt work
  const rate = checkLoginRateLimit(email, ip)
  if (!rate.allowed) {
    await connectDB().catch(() => null)
    await recordAuthEvent({
      type: 'signin_blocked',
      email,
      ip,
      userAgent,
      detail: `${rate.reason}:retry_${rate.retryAfterSec}s`,
    })
    setResponseHeader(event, 'Retry-After', rate.retryAfterSec)
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many sign-in attempts. Please try again later.',
      data: { message: 'Too many sign-in attempts. Please try again later.' },
    })
  }

  await connectDB()

  const result = await signIn(email, password)
  if (!result.ok) {
    if (result.reason === 'invalid') {
      recordLoginFailure(email, ip)
    }

    await recordAuthEvent({
      type: 'signin_failed',
      userId: result.userId ?? null,
      email,
      ip,
      userAgent,
      detail: result.reason,
    })

    throw createError({
      statusCode: 401,
      statusMessage: 'Incorrect email or password.',
      data: { message: 'Incorrect email or password.' },
    })
  }

  clearLoginFailures(email, ip)

  const session = await startSession(result.user, { ip, userAgent })
  setSessionCookies(event, {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    refreshMaxAgeSec: session.refreshMaxAgeSec,
  })

  await recordAuthEvent({
    type: 'signin_success',
    userId: result.user._id,
    email: result.user.email,
    ip,
    userAgent,
    detail: `session:${session.sessionId}`,
  })

  return {
    status: 'success',
    message: 'Signed in successfully',
    data: {
      user: formatSafeUser(result.user),
      sessionId: session.sessionId,
      accessExpiresAt: session.accessExpiresAt,
      redirectTo: safeRedirect(redirect),
    },
  }
})
