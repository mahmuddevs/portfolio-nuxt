import type { H3Event } from 'h3'
import { getSessionStatus, refreshSession } from '../services/auth/auth-service'
import { getClientIp, getUserAgent } from '../utils/client-ip'
import {
  clearSessionCookies,
  getAuthCookieNames,
  rewriteRequestCookies,
  setSessionCookies,
} from '../utils/cookie-util'
import { verifyAccessToken } from '../utils/jwt'
import { safeRedirect, SIGN_IN_PATH } from '../../shared/utils/redirect'

type ProxyAuthState =
  | { state: 'authenticated' }
  | {
      state: 'refreshed'
      accessToken: string
      refreshToken?: string
      refreshMaxAgeSec?: number
    }
  | { state: 'anonymous' }
  | { state: 'rejected' }
  | { state: 'unavailable' }

function isProtectedPath(pathname: string): boolean {
  return pathname === '/dashboard' || pathname.startsWith('/dashboard/')
}

function isGuestAuthPath(pathname: string): boolean {
  return pathname === SIGN_IN_PATH || pathname === `${SIGN_IN_PATH}/`
}

async function resolveProtectedAuth(event: H3Event): Promise<ProxyAuthState> {
  const { accessCookieName, refreshCookieName } = getAuthCookieNames()
  const accessToken = getCookie(event, accessCookieName)
  const refreshToken = getCookie(event, refreshCookieName)

  let accessInvalid = false
  if (accessToken) {
    const verified = await verifyAccessToken(accessToken)
    if (verified.status === 'valid') {
      return { state: 'authenticated' }
    }
    if (verified.status === 'invalid') {
      accessInvalid = true
    }
  }

  if (!refreshToken) {
    return accessInvalid ? { state: 'rejected' } : { state: 'anonymous' }
  }

  try {
    await connectDB()
  } catch {
    return { state: 'unavailable' }
  }

  const result = await refreshSession(refreshToken, {
    ip: getClientIp(event),
    userAgent: getUserAgent(event),
  })

  if (result.status === 'rotated') {
    return {
      state: 'refreshed',
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      refreshMaxAgeSec: result.refreshMaxAgeSec,
    }
  }

  if (result.status === 'grace') {
    return {
      state: 'refreshed',
      accessToken: result.accessToken,
    }
  }

  if (result.status === 'unavailable') {
    return { state: 'unavailable' }
  }

  return { state: 'rejected' }
}

export default defineEventHandler(async (event) => {
  const method = event.method.toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') return

  const url = getRequestURL(event)
  const pathname = url.pathname

  // Skip API, Nuxt internals, and static assets
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_nuxt/') ||
    pathname.startsWith('/__nuxt')
  ) {
    return
  }

  const isProtected = isProtectedPath(pathname)
  const isGuest = isGuestAuthPath(pathname)
  if (!isProtected && !isGuest) return

  const { accessCookieName, refreshCookieName } = getAuthCookieNames()

  if (isProtected) {
    let authState: ProxyAuthState
    try {
      authState = await resolveProtectedAuth(event)
    } catch (err) {
      console.error('[auth:proxy] Protected route check error (fail closed):', err)
      return sendRedirect(
        event,
        `${SIGN_IN_PATH}?redirect=${encodeURIComponent(`${pathname}${url.search}`)}`,
        302,
      )
    }

    if (authState.state === 'authenticated') {
      return
    }

    if (authState.state === 'refreshed') {
      setSessionCookies(event, {
        accessToken: authState.accessToken,
        refreshToken: authState.refreshToken,
        refreshMaxAgeSec: authState.refreshMaxAgeSec,
      })

      const cookieUpdates: Record<string, string> = {
        [accessCookieName]: authState.accessToken,
      }
      if (authState.refreshToken) {
        cookieUpdates[refreshCookieName] = authState.refreshToken
      }
      rewriteRequestCookies(event, cookieUpdates)
      event.context._refreshedAccessToken = authState.accessToken
      return
    }

    if (authState.state === 'unavailable') {
      throw createError({
        statusCode: 503,
        statusMessage: 'Authentication service temporarily unavailable. Please try again shortly.',
        data: { message: 'Authentication service temporarily unavailable. Please try again shortly.' },
      })
    }

    if (authState.state === 'rejected') {
      clearSessionCookies(event)
    }

    // anonymous or rejected -> redirect to sign-in (keep cookies on anonymous)
    const target = `${SIGN_IN_PATH}?redirect=${encodeURIComponent(`${pathname}${url.search}`)}`
    return sendRedirect(event, target, 302)
  }

  // Guest route (/admin)
  const accessToken = getCookie(event, accessCookieName)
  const refreshToken = getCookie(event, refreshCookieName)
  if (!accessToken && !refreshToken) {
    return
  }

  try {
    await connectDB()

    if (accessToken) {
      const sessionStatus = await getSessionStatus(accessToken)
      if (sessionStatus.status === 'unavailable') {
        // Keep cookies and render sign-in page without forcing refresh during transient outage
        return
      }
      if (sessionStatus.status === 'valid') {
        const redirectTarget = safeRedirect(url.searchParams.get('redirect'))
        return sendRedirect(event, redirectTarget, 302)
      }
    }

    if (refreshToken) {
      const result = await refreshSession(refreshToken, {
        ip: getClientIp(event),
        userAgent: getUserAgent(event),
      })

      if (result.status === 'rotated' || result.status === 'grace') {
        setSessionCookies(event, {
          accessToken: result.accessToken,
          refreshToken: result.status === 'rotated' ? result.refreshToken : undefined,
          refreshMaxAgeSec: result.status === 'rotated' ? result.refreshMaxAgeSec : undefined,
        })
        const redirectTarget = safeRedirect(url.searchParams.get('redirect'))
        return sendRedirect(event, redirectTarget, 302)
      }

      if (result.status === 'rejected') {
        clearSessionCookies(event)
      }
      // unavailable -> keep cookies and render sign-in page
      return
    }

    // Dead access token with no refresh token
    clearSessionCookies(event)
  } catch (err) {
    // Fail safe on guest route: log, keep cookies, render sign-in page
    console.error('[auth:proxy] Guest route check error:', err)
  }
})
