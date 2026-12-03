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
    endpoint.includes('/auth/logout') ||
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
      const target = safeRedirect(route.fullPath, '')
      navigateTo(target ? `/admin?redirect=${encodeURIComponent(target)}` : '/admin')
    }
  }
}

const executeTokenRefresh = async (baseUrl: string): Promise<void> => {
  if (!refreshPromise) {
    const fetcher = (import.meta.server ? useRequestFetch() : $fetch) as typeof $fetch
    refreshPromise = (async () => {
      try {
        await fetcher(`${baseUrl}/auth/refresh-access-token`, {
          method: 'POST',
          credentials: 'include',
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

  // useRequestFetch forwards SSR cookies and Set-Cookie headers cleanly across Nitro
  const fetcher = (import.meta.server ? useRequestFetch() : $fetch) as typeof $fetch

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

  try {
    return await fetcher<TResponse>(`${baseUrl}${endpoint}`, requestOpts)
  } catch (err: any) {
    const status: number | undefined = err?.statusCode ?? err?.response?.status ?? err?.status
    const fieldErrors: Record<string, string> | undefined =
      err?.data?.data?.errors ?? err?.data?.errors
    const message: string =
      err?.data?.data?.message ||
      err?.data?.message ||
      err?.statusMessage ||
      err?.message ||
      'Something went wrong'

    if (status === 403) {
      handleUnauthorizedRedirect()
      throw { message: 'Unauthorized access', status } as ApiError
    }

    if (status === 401) {
      if (isAuthEndpoint(endpoint)) {
        if (!endpoint.includes('/auth/login')) {
          handleUnauthorizedRedirect()
        }
        throw { message: message || 'Unauthorized access', status, errors: fieldErrors } as ApiError
      }

      if (isGuest) {
        handleUnauthorizedRedirect()
        throw { message: 'No active session. Please login.', status: 401 } as ApiError
      }

      try {
        await executeTokenRefresh(baseUrl)
        return await fetcher<TResponse>(`${baseUrl}${endpoint}`, requestOpts)
      } catch {
        handleUnauthorizedRedirect()
        throw { message: 'Session expired. Please login again.', status: 401 } as ApiError
      }
    }

    if (import.meta.client && status !== 401 && status !== 403) {
      console.error('Fetch error:', err)
    }

    throw { message, status, errors: fieldErrors } as ApiError
  }
}
