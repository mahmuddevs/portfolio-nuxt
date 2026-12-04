import { getSessionStatus, refreshSession } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import {
  clearSessionCookies,
  getAuthCookieNames,
  setSessionCookies,
} from '../../utils/cookie-util'
import { formatSafeUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const { accessCookieName, refreshCookieName } = getAuthCookieNames()
  const accessToken =
    (event.context._refreshedAccessToken as string | undefined) ||
    getCookie(event, accessCookieName)
  const refreshToken = getCookie(event, refreshCookieName)

  if (!accessToken && !refreshToken) {
    return {
      status: 'success',
      message: 'No active session',
      data: {
        user: null,
        sessionId: null,
        isGuest: true,
        accessExpiresAt: null,
      },
    }
  }

  try {
    await connectDB()
  } catch {
    // Preserve cookies on transient DB outage and surface 503 so clients do not falsely log out
    throw createError({
      statusCode: 503,
      statusMessage: 'Authentication service temporarily unavailable.',
      data: { message: 'Authentication service temporarily unavailable.' },
    })
  }

  if (accessToken) {
    const active = await getSessionStatus(accessToken)
    if (active.status === 'unavailable') {
      throw createError({
        statusCode: 503,
        statusMessage: 'Authentication service temporarily unavailable.',
        data: { message: 'Authentication service temporarily unavailable.' },
      })
    }
    if (active.status === 'valid') {
      return {
        status: 'success',
        message: 'Authentication verified',
        data: {
          user: formatSafeUser(active.user),
          sessionId: active.sessionId,
          isGuest: false,
          accessExpiresAt: active.accessExpiresAt,
        },
      }
    }
  }

  if (refreshToken) {
    const refreshed = await refreshSession(refreshToken, {
      ip: getClientIp(event),
      userAgent: getUserAgent(event),
    })

    if (refreshed.status === 'rotated' || refreshed.status === 'grace') {
      setSessionCookies(event, {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.status === 'rotated' ? refreshed.refreshToken : undefined,
        refreshMaxAgeSec:
          refreshed.status === 'rotated' ? refreshed.refreshMaxAgeSec : undefined,
      })

      return {
        status: 'success',
        message: 'Authentication verified',
        data: {
          user: formatSafeUser(refreshed.user),
          sessionId: refreshed.sessionId,
          isGuest: false,
          accessExpiresAt: refreshed.accessExpiresAt,
        },
      }
    }

    if (refreshed.status === 'unavailable') {
      throw createError({
        statusCode: 503,
        statusMessage: 'Authentication service temporarily unavailable.',
        data: { message: 'Authentication service temporarily unavailable.' },
      })
    }

    if (refreshed.status === 'rejected') {
      clearSessionCookies(event)
    }

    return {
      status: 'success',
      message: 'Session inactive',
      data: {
        user: null,
        sessionId: null,
        isGuest: true,
        accessExpiresAt: null,
      },
    }
  }

  // Dead access token with no refresh token
  clearSessionCookies(event)
  return {
    status: 'success',
    message: 'Session invalid',
    data: {
      user: null,
      sessionId: null,
      isGuest: true,
      accessExpiresAt: null,
    },
  }
})
