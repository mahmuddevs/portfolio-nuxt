import { revokeSessionByTokens } from '../../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../../utils/client-ip'
import { clearSessionCookies, getAuthCookieNames } from '../../utils/cookie-util'

export default defineEventHandler(async (event) => {
  const { accessCookieName, refreshCookieName } = getAuthCookieNames()
  const accessToken = getCookie(event, accessCookieName)
  const refreshToken = getCookie(event, refreshCookieName)

  try {
    if (accessToken || refreshToken) {
      await connectDB()
      await revokeSessionByTokens(
        { accessToken, refreshToken },
        {
          ip: getClientIp(event),
          userAgent: getUserAgent(event),
        },
      )
    }
  } catch (err) {
    // Still clear cookies even if DB revocation fails
    console.error('[auth:logout] Revocation failed:', err)
  } finally {
    clearSessionCookies(event)
  }

  return {
    status: 'success',
    message: 'Logged out successfully',
  }
})
