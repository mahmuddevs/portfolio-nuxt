import { safeRedirect } from '../../shared/utils/redirect'

export type FetchOptions<TBody = unknown> = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: TBody
  query?: Record<string, any>
  private?: boolean
  headers?: Record<string, string>
  nuxtApp?: ReturnType<typeof useNuxtApp>
}

export type ApiError = {
  message: string
  status?: number
  errors?: Record<string, string>
}

type SsrAwareEvent = {
  node?: {
    req?: { headers?: Record<string, string | string[] | undefined> }
    res?: {
      getHeader?: (name: string) => number | string | string[] | undefined
      setHeader?: (name: string, value: number | string | readonly string[]) => void
    }
  }
  context?: Record<string, any>
  web?: {
    request?: {
      headers?: Headers
    }
  }
  _headers?: Headers
}

type NuxtAuthState = {
  _authRefreshPromise?: Promise<number | null> | null
  _onSessionExpired?: (() => void) | null
  _onTokenRefreshed?: ((accessExpiresAt: number | null) => void) | null
}

export const AUTH_BROADCAST_CHANNEL = 'portfolio-auth'
const AUTH_REFRESH_LOCK_NAME = 'portfolio-auth-refresh'
const LAST_REFRESH_STORAGE_KEY = 'portfolio:auth:lastRefresh'
const RECENT_REFRESH_REUSE_WINDOW_MS = 3000

export type AuthBroadcastMessage =
  | { type: 'refreshed'; accessExpiresAt: number | null }
  | { type: 'signed-out' }

export const registerSessionExpiredHandler = (
  nuxtApp: ReturnType<typeof useNuxtApp>,
  callback: () => void,
) => {
  ;(nuxtApp as unknown as NuxtAuthState)._onSessionExpired = callback
}

export const registerTokenRefreshedHandler = (
  nuxtApp: ReturnType<typeof useNuxtApp>,
  callback: (accessExpiresAt: number | null) => void,
) => {
  ;(nuxtApp as unknown as NuxtAuthState)._onTokenRefreshed = callback
}

export const broadcastAuthEvent = (payload: AuthBroadcastMessage) => {
  if (!import.meta.client || typeof BroadcastChannel === 'undefined') return
  try {
    const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL)
    channel.postMessage(payload)
    channel.close()
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
}

const readRecentRefreshMeta = (): { refreshedAt: number; accessExpiresAt: number | null } | null => {
  if (!import.meta.client) return null
  try {
    const raw = localStorage.getItem(LAST_REFRESH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.refreshedAt !== 'number') return null
    return {
      refreshedAt: parsed.refreshedAt,
      accessExpiresAt: typeof parsed.accessExpiresAt === 'number' ? parsed.accessExpiresAt : null,
    }
  } catch {
    return null
  }
}

export const recordClientRefreshMeta = (accessExpiresAt: number | null) => {
  if (!import.meta.client) return
  try {
    localStorage.setItem(
      LAST_REFRESH_STORAGE_KEY,
      JSON.stringify({ refreshedAt: Date.now(), accessExpiresAt }),
    )
  } catch {
    // Ignore storage quota / private mode failures
  }
  broadcastAuthEvent({ type: 'refreshed', accessExpiresAt })
}

export const withCrossTabAuthLock = async <T>(task: () => Promise<T>): Promise<T> => {
  if (import.meta.client && typeof navigator !== 'undefined' && navigator.locks?.request) {
    return await navigator.locks.request(AUTH_REFRESH_LOCK_NAME, task)
  }
  return await task()
}

export const waitForPendingAuthRefresh = async (
  nuxtApp: ReturnType<typeof useNuxtApp>,
): Promise<void> => {
  const authState = nuxtApp as unknown as NuxtAuthState
  if (authState._authRefreshPromise) {
    try {
      await authState._authRefreshPromise
    } catch {
      // Callers handle their own auth check / fallback
    }
  }
}

const isAuthEndpoint = (endpoint: string): boolean => {
  const path = endpoint.split('?')[0] || ''
  return (
    path === '/auth' ||
    path === '/auth/login' ||
    path === '/auth/logout' ||
    path === '/auth/refresh-access-token'
  )
}

const shouldAutoSendCredentials = (endpoint: string): boolean => {
  return endpoint.startsWith('/auth')
}

const cleanQueryParams = (params?: Record<string, any>): Record<string, any> | undefined => {
  if (!params) return undefined
  const cleaned: Record<string, any> = {}
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      cleaned[key] = val
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined
}

export const extractSetCookies = (headers?: Headers | null): string[] => {
  if (!headers) return []
  const withGetSetCookie = headers as Headers & { getSetCookie?: () => string[] }
  if (typeof withGetSetCookie.getSetCookie === 'function') {
    return withGetSetCookie.getSetCookie()
  }
  const single = headers.get('set-cookie')
  return single ? [single] : []
}

export const parseSetCookieEntry = (
  rawSetCookie: string,
): { name: string; value: string | null; path: string } | null => {
  const parts = rawSetCookie.split(';').map((p) => p.trim())
  const pair = parts[0]
  if (!pair) return null

  const eqIdx = pair.indexOf('=')
  if (eqIdx <= 0) return null

  const name = pair.slice(0, eqIdx).trim()
  const rawValue = pair.slice(eqIdx + 1)
  let path = '/'
  const isDeleted = parts.slice(1).some((attr) => {
    const lower = attr.toLowerCase()
    if (lower.startsWith('path=')) {
      path = attr.slice(5).trim() || '/'
    }
    return lower === 'max-age=0' || lower.startsWith('expires=thu, 01 jan 1970')
  })

  return { name, value: isDeleted || !rawValue ? null : rawValue, path }
}

const mergeSetCookieList = (existing: string[], incoming: string[]): string[] => {
  const byKey = new Map<string, string>()
  const keyFor = (raw: string, fallbackIdx: number) => {
    const parsed = parseSetCookieEntry(raw)
    return parsed ? `${parsed.name};${parsed.path}` : `raw:${fallbackIdx}:${raw}`
  }

  existing.forEach((entry, idx) => byKey.set(keyFor(entry, idx), entry))
  incoming.forEach((entry, idx) => byKey.set(keyFor(entry, existing.length + idx), entry))
  return Array.from(byKey.values())
}

export const applySetCookiesToSsrEvent = (
  event: SsrAwareEvent | undefined,
  setCookies: string[],
) => {
  if (!event || setCookies.length === 0) return

  const res = event.node?.res
  if (res?.getHeader && res?.setHeader) {
    const existing = res.getHeader('set-cookie')
    const currentList = Array.isArray(existing)
      ? existing.map(String)
      : existing
        ? [String(existing)]
        : []
    res.setHeader('set-cookie', mergeSetCookieList(currentList, setCookies))
  }

  // Clear cached middleware access token so subsequent SSR calls read the updated cookie header
  if (event.context && '_refreshedAccessToken' in event.context) {
    delete event.context._refreshedAccessToken
  }

  const reqHeaders = event.node?.req?.headers
  if (!reqHeaders) return

  const existingRaw = typeof reqHeaders.cookie === 'string' ? reqHeaders.cookie : ''
  const cookieMap = new Map<string, string>()
  for (const part of existingRaw.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx <= 0) continue
    cookieMap.set(trimmed.slice(0, eqIdx).trim(), trimmed.slice(eqIdx + 1))
  }

  for (const raw of setCookies) {
    const parsed = parseSetCookieEntry(raw)
    if (!parsed) continue
    if (parsed.value === null) {
      cookieMap.delete(parsed.name)
    } else {
      cookieMap.set(parsed.name, parsed.value)
    }
  }

  const rebuilt = Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')

  reqHeaders.cookie = rebuilt

  // Keep H3's cached Web Headers and portable request headers in sync for subsequent SSR fetches
  for (const webHeaders of [event._headers, event.web?.request?.headers]) {
    if (!webHeaders) continue
    if (rebuilt) {
      webHeaders.set('cookie', rebuilt)
    } else {
      webHeaders.delete('cookie')
    }
  }
}

export const extractApiErrorDetails = (err: any): {
  status?: number
  fieldErrors?: Record<string, string>
  message: string
} => {
  const status: number | undefined = err?.statusCode ?? err?.response?.status ?? err?.status
  const fieldErrors: Record<string, string> | undefined =
    err?.data?.data?.errors ?? err?.data?.errors
  const message: string =
    err?.data?.data?.message ||
    err?.data?.message ||
    err?.statusMessage ||
    err?.message ||
    'Something went wrong'

  return { status, fieldErrors, message }
}

const handleUnauthorizedRedirect = (nuxtApp: ReturnType<typeof useNuxtApp>) => {
  const authState = nuxtApp as unknown as NuxtAuthState
  authState._onSessionExpired?.()
  broadcastAuthEvent({ type: 'signed-out' })

  if (import.meta.client) {
    nuxtApp.runWithContext(() => {
      const route = useRoute()
      if (route.path.startsWith('/dashboard')) {
        const target = safeRedirect(route.fullPath, '')
        navigateTo(target ? `/admin?redirect=${encodeURIComponent(target)}` : '/admin')
      }
    })
  }
}

export const executeTokenRefresh = async (
  nuxtApp: ReturnType<typeof useNuxtApp>,
  fetcher: typeof $fetch,
  baseUrl: string,
  ssrEvent?: SsrAwareEvent,
): Promise<number | null> => {
  const authState = nuxtApp as unknown as NuxtAuthState
  if (!authState._authRefreshPromise) {
    const attemptStartedAt = Date.now()
    authState._authRefreshPromise = withCrossTabAuthLock(async () => {
      try {
        if (import.meta.client) {
          const recent = readRecentRefreshMeta()
          const refreshedRecently =
            recent &&
            (recent.refreshedAt >= attemptStartedAt - 1500 ||
              Date.now() - recent.refreshedAt < RECENT_REFRESH_REUSE_WINDOW_MS) &&
            (!recent.accessExpiresAt || recent.accessExpiresAt > Date.now() + 1000)

          if (refreshedRecently) {
            authState._onTokenRefreshed?.(recent.accessExpiresAt)
            return recent.accessExpiresAt
          }
        }

        const res = await fetcher.raw<{ data?: { accessExpiresAt?: number | null } }>(
          `${baseUrl}/auth/refresh-access-token`,
          {
            method: 'POST',
            credentials: 'include',
          },
        )
        if (import.meta.server && ssrEvent) {
          applySetCookiesToSsrEvent(ssrEvent, extractSetCookies(res.headers))
        }
        const accessExpiresAt =
          typeof res._data?.data?.accessExpiresAt === 'number'
            ? res._data.data.accessExpiresAt
            : null
        if (import.meta.client) {
          recordClientRefreshMeta(accessExpiresAt)
        }
        authState._onTokenRefreshed?.(accessExpiresAt)
        return accessExpiresAt
      } catch (err: any) {
        if (import.meta.server && ssrEvent && err?.response?.headers) {
          applySetCookiesToSsrEvent(ssrEvent, extractSetCookies(err.response.headers))
        }
        throw err
      } finally {
        authState._authRefreshPromise = null
      }
    })
  }
  return await authState._authRefreshPromise
}

const captureRequestDeps = (nuxtApp: ReturnType<typeof useNuxtApp>) => {
  let deps!: {
    baseUrl: string
    ssrEvent: SsrAwareEvent | undefined
    fetcher: typeof $fetch
  }
  nuxtApp.runWithContext(() => {
    const config = useRuntimeConfig()
    deps = {
      baseUrl: (config.public.apiBase || '/api').replace(/\/+$/, ''),
      ssrEvent: import.meta.server
        ? (useRequestEvent() as unknown as SsrAwareEvent | undefined)
        : undefined,
      fetcher: (import.meta.server ? useRequestFetch() : $fetch) as typeof $fetch,
    }
  })
  return deps
}

export const refreshAuthSession = async (
  nuxtApp: ReturnType<typeof useNuxtApp>,
): Promise<number | null> => {
  const { baseUrl, ssrEvent, fetcher } = captureRequestDeps(nuxtApp)
  return await executeTokenRefresh(nuxtApp, fetcher, baseUrl, ssrEvent)
}

export const apiFetch = async <TResponse = unknown, TBody = unknown>(
  endpoint: string,
  options: FetchOptions<TBody> = {},
): Promise<TResponse> => {
  // Capture Nuxt composables synchronously before any await (supporting post-await calls with explicit nuxtApp)
  const nuxtApp = options.nuxtApp ?? useNuxtApp()
  const { baseUrl, ssrEvent, fetcher } = captureRequestDeps(nuxtApp)

  const autoPrivate = shouldAutoSendCredentials(endpoint)
  const {
    method = 'GET',
    body,
    query,
    private: isPrivate = options.private ?? autoPrivate,
    headers = {},
  } = options

  const requestOpts = {
    method,
    query: cleanQueryParams(query),
    headers,
    credentials: (isPrivate ? 'include' : 'same-origin') as RequestCredentials,
    body: body as any,
  }

  const performFetch = async (): Promise<TResponse> => {
    if (import.meta.server) {
      const res = await fetcher.raw<TResponse>(`${baseUrl}${endpoint}`, requestOpts)
      if (ssrEvent) {
        applySetCookiesToSsrEvent(ssrEvent, extractSetCookies(res.headers))
      }
      return res._data as TResponse
    }
    return await fetcher<TResponse>(`${baseUrl}${endpoint}`, requestOpts)
  }

  try {
    return await performFetch()
  } catch (err: any) {
    if (import.meta.server && ssrEvent && err?.response?.headers) {
      applySetCookiesToSsrEvent(ssrEvent, extractSetCookies(err.response.headers))
    }

    const { status, fieldErrors, message } = extractApiErrorDetails(err)

    if (status === 403) {
      handleUnauthorizedRedirect(nuxtApp)
      throw { message: 'Unauthorized access', status } as ApiError
    }

    if (status === 401) {
      if (isAuthEndpoint(endpoint)) {
        if (!endpoint.includes('/auth/login')) {
          handleUnauthorizedRedirect(nuxtApp)
        }
        throw { message: message || 'Unauthorized access', status, errors: fieldErrors } as ApiError
      }

      // 1. Refresh tokens once under the per-app single-flight lock
      try {
        await executeTokenRefresh(nuxtApp, fetcher, baseUrl, ssrEvent)
      } catch (refreshErr: any) {
        const refreshDetails = extractApiErrorDetails(refreshErr)
        if (refreshDetails.status === 401 || refreshDetails.status === 403) {
          handleUnauthorizedRedirect(nuxtApp)
          throw { message: 'Session expired. Please login again.', status: 401 } as ApiError
        }
        throw {
          message: refreshDetails.message || 'Authentication service temporarily unavailable.',
          status: refreshDetails.status ?? 503,
        } as ApiError
      }

      // 2. Retry the original request without blaming session expiry for 400/404/500 errors
      try {
        return await performFetch()
      } catch (retryErr: any) {
        const retryDetails = extractApiErrorDetails(retryErr)
        if (retryDetails.status === 401 || retryDetails.status === 403) {
          handleUnauthorizedRedirect(nuxtApp)
        }
        throw {
          message: retryDetails.message,
          status: retryDetails.status,
          errors: retryDetails.fieldErrors,
        } as ApiError
      }
    }

    if (import.meta.client && status !== 401 && status !== 403) {
      console.error('Fetch error:', err)
    }

    throw { message, status, errors: fieldErrors } as ApiError
  }
}
