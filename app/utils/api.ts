import { safeRedirect } from '../../shared/utils/redirect'

export type FetchOptions<TBody = unknown> = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: TBody
  query?: Record<string, any>
  private?: boolean
  headers?: Record<string, string>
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
  _headers?: Headers
}

type NuxtAuthState = {
  _authRefreshPromise?: Promise<void> | null
  _onSessionExpired?: (() => void) | null
}

export const registerSessionExpiredHandler = (
  nuxtApp: ReturnType<typeof useNuxtApp>,
  callback: () => void,
) => {
  ;(nuxtApp as unknown as NuxtAuthState)._onSessionExpired = callback
}

const isAuthEndpoint = (endpoint: string): boolean => {
  const path = endpoint.split('?')[0] || ''
  return (
    path === '/auth' ||
    path.includes('/auth/login') ||
    path.includes('/auth/logout') ||
    path.includes('/auth/refresh-access-token')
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
): { name: string; value: string | null } | null => {
  const parts = rawSetCookie.split(';').map((p) => p.trim())
  const pair = parts[0]
  if (!pair) return null

  const eqIdx = pair.indexOf('=')
  if (eqIdx <= 0) return null

  const name = pair.slice(0, eqIdx).trim()
  const rawValue = pair.slice(eqIdx + 1)
  const isDeleted = parts.slice(1).some((attr) => {
    const lower = attr.toLowerCase()
    return lower === 'max-age=0' || lower.startsWith('expires=thu, 01 jan 1970')
  })

  return { name, value: isDeleted || !rawValue ? null : rawValue }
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
    res.setHeader('set-cookie', [...currentList, ...setCookies])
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

  // Keep H3's cached Web Headers in sync for subsequent useRequestFetch calls
  if (event._headers) {
    if (rebuilt) {
      event._headers.set('cookie', rebuilt)
    } else {
      event._headers.delete('cookie')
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

  if (import.meta.client) {
    nuxtApp.runWithContext(() => {
      const route = useRoute()
      if (!route.path.startsWith('/admin')) {
        const target = safeRedirect(route.fullPath, '')
        navigateTo(target ? `/admin?redirect=${encodeURIComponent(target)}` : '/admin')
      }
    })
  }
}

const executeTokenRefresh = async (
  nuxtApp: ReturnType<typeof useNuxtApp>,
  fetcher: typeof $fetch,
  baseUrl: string,
  ssrEvent?: SsrAwareEvent,
): Promise<void> => {
  const authState = nuxtApp as unknown as NuxtAuthState
  if (!authState._authRefreshPromise) {
    authState._authRefreshPromise = (async () => {
      try {
        const res = await fetcher.raw(`${baseUrl}/auth/refresh-access-token`, {
          method: 'POST',
          credentials: 'include',
        })
        if (import.meta.server && ssrEvent) {
          applySetCookiesToSsrEvent(ssrEvent, extractSetCookies(res.headers))
        }
      } catch (err: any) {
        if (import.meta.server && ssrEvent && err?.response?.headers) {
          applySetCookiesToSsrEvent(ssrEvent, extractSetCookies(err.response.headers))
        }
        throw err
      } finally {
        authState._authRefreshPromise = null
      }
    })()
  }
  await authState._authRefreshPromise
}

export const apiFetch = async <TResponse = unknown, TBody = unknown>(
  endpoint: string,
  options: FetchOptions<TBody> = {},
): Promise<TResponse> => {
  // Capture Nuxt composables synchronously before any await
  const nuxtApp = useNuxtApp()
  const config = useRuntimeConfig()
  const ssrEvent = import.meta.server ? (useRequestEvent() as unknown as SsrAwareEvent | undefined) : undefined
  const fetcher = (import.meta.server ? useRequestFetch() : $fetch) as typeof $fetch
  const baseUrl = (config.public.apiBase || '/api').replace(/\/+$/, '')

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
