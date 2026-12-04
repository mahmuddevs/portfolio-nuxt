import type { H3Event } from 'h3'
import { getServerEnv } from './env'

export function detectCookieSecure(event: H3Event): boolean {
  const { authCookieSecure } = getServerEnv()
  if (authCookieSecure === 'true') return true
  if (authCookieSecure === 'false') return false

  const forwardedProto = getHeader(event, 'x-forwarded-proto')
  if (forwardedProto) {
    const first = forwardedProto.split(',')[0]?.trim().toLowerCase()
    if (first === 'https') return true
    if (first === 'http') return false
  }

  try {
    return getRequestProtocol(event, { xForwardedProto: true }) === 'https'
  } catch {
    return false
  }
}

export function setSessionCookies(
  event: H3Event,
  tokens: {
    accessToken?: string
    refreshToken?: string
    refreshMaxAgeSec?: number
  },
) {
  const env = getServerEnv()
  const secure = detectCookieSecure(event)

  if (tokens.accessToken) {
    setCookie(event, env.authCookieName, tokens.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure,
      maxAge: env.authAccessTtlSec,
    })
  }

  if (tokens.refreshToken) {
    const maxAge = Math.max(1, Math.floor(tokens.refreshMaxAgeSec ?? env.authRefreshTtlSec))
    setCookie(event, env.authRefreshCookieName, tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure,
      maxAge,
    })
  }
}

export function clearSessionCookies(event: H3Event) {
  const env = getServerEnv()
  const secure = detectCookieSecure(event)
  const names = new Set([
    env.authCookieName,
    env.authRefreshCookieName,
    'accessToken',
    'refreshToken',
  ])

  for (const name of names) {
    deleteCookie(event, name, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure,
    })
  }
}

export function getAuthCookieNames() {
  const env = getServerEnv()
  return {
    accessCookieName: env.authCookieName,
    refreshCookieName: env.authRefreshCookieName,
  }
}

export function rewriteRequestCookies(
  event: H3Event,
  updates: Record<string, string | null>,
) {
  const raw = event.node.req.headers.cookie || ''
  const map = new Map<string, string>()

  for (const part of raw.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx <= 0) continue
    const name = trimmed.slice(0, eqIdx).trim()
    const val = trimmed.slice(eqIdx + 1)
    map.set(name, val)
  }

  for (const [name, val] of Object.entries(updates)) {
    if (val === null) {
      map.delete(name)
    } else {
      map.set(name, encodeURIComponent(val))
    }
  }

  const rebuilt = Array.from(map.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')

  event.node.req.headers.cookie = rebuilt

  // Keep H3's cached Web Headers in sync so useRequestFetch() sees updated cookies on SSR
  const mutableEvent = event as H3Event & { _headers?: Headers }
  if (mutableEvent._headers) {
    if (rebuilt) {
      mutableEvent._headers.set('cookie', rebuilt)
    } else {
      mutableEvent._headers.delete('cookie')
    }
  }
}
