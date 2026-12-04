import { refreshSession } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import {
  clearSessionCookies,
  getAuthCookieNames,
  setSessionCookies,
} from '../../utils/cookie-util'

export default defineEventHandler(async (event) => {
  const { refreshCookieName } = getAuthCookieNames()
  const refreshToken = getCookie(event, refreshCookieName)

  if (!refreshToken) {
    throw createError({
      statusCode: 401,
      statusMessage: 'No active session found. Please login.',
      data: { message: 'No active session found. Please login.' },
    })
  }

  try {
    await connectDB()
  } catch {
    // Keep cookies on transient DB outage
    throw createError({
      statusCode: 503,
      statusMessage: 'Authentication service temporarily unavailable.',
      data: { message: 'Authentication service temporarily unavailable.' },
    })
  }

  const result = await refreshSession(refreshToken, {
    ip: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  if (result.status === 'rotated') {
    setSessionCookies(event, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      refreshMaxAgeSec: result.refreshMaxAgeSec,
    })
    return {
      status: 'success',
      message: 'Token refreshed',
      data: { accessExpiresAt: result.accessExpiresAt },
    }
  }

  if (result.status === 'grace') {
    // Concurrent request within grace window: issue access token only
    setSessionCookies(event, {
      accessToken: result.accessToken,
    })
    return {
      status: 'success',
      message: 'Token refreshed',
      data: { accessExpiresAt: result.accessExpiresAt },
    }
  }

  if (result.status === 'unavailable') {
    throw createError({
      statusCode: 503,
      statusMessage: 'Authentication service temporarily unavailable.',
      data: { message: 'Authentication service temporarily unavailable.' },
    })
  }

  // Only rejected clears cookies
  clearSessionCookies(event)
  throw createError({
    statusCode: 401,
    statusMessage: 'Session invalid or expired. Please login again.',
    data: { message: 'Session invalid or expired. Please login again.' },
  })
})
