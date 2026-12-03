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
}

let refreshPromise: Promise<void> | null = null
let isGuest = false
let onSessionExpired: (() => void) | null = null

export const setIsGuest = (value: boolean) => {
  isGuest = value
}

export const setSessionExpiredCallback = (callback: () => void) => {
  onSessionExpired = callback
}

const isAuthEndpoint = (endpoint: string): boolean => {
  return (
    endpoint.includes('/auth/login') ||
    endpoint.includes('/auth/refresh-access-token')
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

const handleUnauthorizedRedirect = () => {
  if (onSessionExpired) {
    onSessionExpired()
  }
  if (import.meta.client) {
    const route = useRoute()
    if (!route.path.startsWith('/admin')) {
      navigateTo('/admin')
    }
  }
}

const executeTokenRefresh = async (baseUrl: string, serverHeaders?: Record<string, string>): Promise<void> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        await $fetch(`${baseUrl}/auth/refresh-access-token`, {
          method: 'POST',
          credentials: 'include',
          headers: serverHeaders,
        })
      } finally {
        refreshPromise = null
      }
    })()
  }
  await refreshPromise
}

export const apiFetch = async <TResponse = unknown, TBody = unknown>(
  endpoint: string,
  options: FetchOptions<TBody> = {},
): Promise<TResponse> => {
  const config = useRuntimeConfig()
  const baseUrl = (config.public.apiBase || '/api').replace(/\/+$/, '')

  // Capture SSR cookie header synchronously before any await
  const ssrCookieHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined

  const autoPrivate = shouldAutoSendCredentials(endpoint)
  const {
    method = 'GET',
    body,
    query,
    private: isPrivate = options.private ?? autoPrivate,
    headers = {},
  } = options

  const mergedHeaders: Record<string, string> = {
    ...(ssrCookieHeaders?.cookie ? { cookie: ssrCookieHeaders.cookie } : {}),
    ...headers,
  }

  const requestOpts = {
    method,
    query: cleanQueryParams(query),
    headers: mergedHeaders,
    credentials: (isPrivate ? 'include' : 'same-origin') as RequestCredentials,
    body: body as any,
  }

  try {
    return await $fetch<TResponse>(`${baseUrl}${endpoint}`, requestOpts)
  } catch (err: any) {
    const status: number | undefined = err?.statusCode ?? err?.response?.status ?? err?.status
    const message: string = err?.data?.message || err?.statusMessage || err?.message || 'Something went wrong'

    if (status === 403) {
      handleUnauthorizedRedirect()
      throw { message: 'Unauthorized access', status } as ApiError
    }

    if (status === 401) {
      if (isAuthEndpoint(endpoint)) {
        handleUnauthorizedRedirect()
        throw { message: message || 'Unauthorized access', status } as ApiError
      }

      if (isGuest) {
        handleUnauthorizedRedirect()
        throw { message: 'No active session. Please login.', status: 401 } as ApiError
      }

      try {
        await executeTokenRefresh(baseUrl, ssrCookieHeaders)
        return await $fetch<TResponse>(`${baseUrl}${endpoint}`, requestOpts)
      } catch {
        handleUnauthorizedRedirect()
        throw { message: 'Session expired. Please login again.', status: 401 } as ApiError
      }
    }

    if (import.meta.client && status !== 401 && status !== 403) {
      console.error('Fetch error:', err)
    }

    throw { message, status } as ApiError
  }
}
