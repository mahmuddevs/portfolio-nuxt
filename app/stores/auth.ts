import { defineStore } from 'pinia'
import {
  apiFetch,
  broadcastAuthEvent,
  recordClientRefreshMeta,
  refreshAuthSession,
  registerSessionExpiredHandler,
  registerTokenRefreshedHandler,
  waitForPendingAuthRefresh,
  withCrossTabAuthLock,
} from '~/utils/api'

export interface User {
  id: string
  email: string
  role: string
  status?: 'active' | 'banned'
  name?: string
  firstName?: string
  lastName?: string
  lastLoginAt?: string | null
  avatarUrl?: string | null
  resumeUrl?: string | null
  resumePreviewUrl?: string | null
  headline?: string
  bio?: string
}

export const useAuthStore = defineStore('auth', () => {
  const nuxtApp = useNuxtApp()
  const user = ref<User | null>(null)
  const sessionId = ref<string | null>(null)
  const isGuest = ref(false)
  const isAuthenticated = ref(false)
  const loading = ref(true)
  const lastVerifiedAt = ref(0)
  const accessExpiresAt = ref<number | null>(null)

  function setUser(
    newUser: User | null,
    nextSessionId: string | null = null,
    nextAccessExpiresAt: number | null = null,
  ) {
    user.value = newUser
    sessionId.value = newUser ? nextSessionId : null
    isAuthenticated.value = !!newUser
    isGuest.value = !newUser
    if (!newUser) {
      accessExpiresAt.value = null
    } else if (typeof nextAccessExpiresAt === 'number') {
      accessExpiresAt.value = nextAccessExpiresAt
    }
  }

  function clearLocalAuth() {
    setUser(null)
    lastVerifiedAt.value = 0
    accessExpiresAt.value = null
  }

  function applyRemoteRefresh(nextExpiresAt: number | null) {
    if (!isAuthenticated.value) return
    lastVerifiedAt.value = Date.now()
    if (typeof nextExpiresAt === 'number') {
      accessExpiresAt.value = nextExpiresAt
    }
  }

  async function login(email: string, password: string, redirect?: string) {
    loading.value = true
    try {
      const data = await nuxtApp.runWithContext(() =>
        apiFetch<{
          data: {
            user: User
            sessionId: string
            accessExpiresAt?: number | null
            redirectTo: string
          }
        }>('/auth/login', {
          method: 'POST',
          body: { email, password, redirect },
          nuxtApp,
        }),
      )

      const nextExpiresAt =
        typeof data.data.accessExpiresAt === 'number' ? data.data.accessExpiresAt : null
      setUser(data.data.user, data.data.sessionId, nextExpiresAt)
      lastVerifiedAt.value = Date.now()
      recordClientRefreshMeta(nextExpiresAt)
      return { success: true, redirectTo: data.data.redirectTo }
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Incorrect email or password.',
        errors: err?.errors as Record<string, string> | undefined,
      }
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    loading.value = true
    try {
      await nuxtApp.runWithContext(() =>
        apiFetch('/auth/logout', { method: 'POST', nuxtApp }),
      )
    } catch (err) {
      console.error('Logout request failed', err)
    } finally {
      clearLocalAuth()
      broadcastAuthEvent({ type: 'signed-out' })
      loading.value = false
    }
  }

  async function logoutAll(): Promise<{ success: boolean; error?: string }> {
    loading.value = true
    try {
      await nuxtApp.runWithContext(() =>
        apiFetch('/auth/logout-all', { method: 'POST', private: true, nuxtApp }),
      )
      clearLocalAuth()
      broadcastAuthEvent({ type: 'signed-out' })
      return { success: true }
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Failed to sign out from all devices.',
      }
    } finally {
      loading.value = false
    }
  }

  let authPromise: Promise<void> | null = null
  let silentRefreshPromise: Promise<void> | null = null

  async function checkAuth(options: { force?: boolean } = {}) {
    if (authPromise) {
      return authPromise
    }

    // Avoid redundant duplicate checks right after SSR hydration, login, or recent verification
    if (
      !loading.value &&
      lastVerifiedAt.value > 0 &&
      Date.now() - lastVerifiedAt.value < (options.force ? 2000 : 1500)
    ) {
      return
    }

    loading.value = true
    authPromise = (async () => {
      try {
        await waitForPendingAuthRefresh(nuxtApp)

        const fetchSession = async () =>
          await nuxtApp.runWithContext(() =>
            apiFetch<{
              data: {
                user: User | null
                sessionId?: string | null
                isGuest?: boolean
                accessExpiresAt?: number | null
              }
            }>('/auth', {
              method: 'POST',
              private: true,
              nuxtApp,
            }),
          )

        const resData = import.meta.client
          ? await withCrossTabAuthLock(fetchSession)
          : await fetchSession()

        const nextExpiresAt =
          typeof resData.data.accessExpiresAt === 'number'
            ? resData.data.accessExpiresAt
            : null
        setUser(resData.data.user, resData.data.sessionId ?? null, nextExpiresAt)
        lastVerifiedAt.value = resData.data.user ? Date.now() : 0
        if (import.meta.client && resData.data.user && nextExpiresAt) {
          recordClientRefreshMeta(nextExpiresAt)
        }
      } catch (err: any) {
        const status = err?.status
        // Preserve authenticated UI state on transient 503/network outages; clear on explicit 401/403 or guest load
        if (status === 401 || status === 403 || !user.value) {
          clearLocalAuth()
        }
      } finally {
        loading.value = false
        authPromise = null
      }
    })()

    return authPromise
  }

  async function refreshTokenSilently(): Promise<void> {
    if (!import.meta.client || !isAuthenticated.value) return
    if (silentRefreshPromise) return silentRefreshPromise

    silentRefreshPromise = (async () => {
      try {
        const nextExpiresAt = await refreshAuthSession(nuxtApp)
        lastVerifiedAt.value = Date.now()
        if (typeof nextExpiresAt === 'number') {
          accessExpiresAt.value = nextExpiresAt
        }
      } catch (err: any) {
        const status = err?.status
        if (status === 401 || status === 403) {
          clearLocalAuth()
        }
      } finally {
        silentRefreshPromise = null
      }
    })()

    return silentRefreshPromise
  }

  registerSessionExpiredHandler(nuxtApp, () => {
    clearLocalAuth()
  })

  registerTokenRefreshedHandler(nuxtApp, (nextExpiresAt) => {
    lastVerifiedAt.value = Date.now()
    if (typeof nextExpiresAt === 'number') {
      accessExpiresAt.value = nextExpiresAt
    }
  })

  const isAdmin = computed(() => user.value?.role === 'admin' && (user.value?.status ?? 'active') === 'active')

  return {
    user,
    sessionId,
    isGuest,
    isAuthenticated,
    loading,
    lastVerifiedAt,
    accessExpiresAt,
    isAdmin,
    login,
    logout,
    logoutAll,
    checkAuth,
    refreshTokenSilently,
    applyRemoteRefresh,
    clearLocalAuth,
    setUser,
  }
})
