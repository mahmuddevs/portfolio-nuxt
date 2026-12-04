import { defineStore } from 'pinia'
import { apiFetch, registerSessionExpiredHandler } from '~/utils/api'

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

  function setUser(newUser: User | null, nextSessionId: string | null = null) {
    user.value = newUser
    sessionId.value = newUser ? nextSessionId : null
    isAuthenticated.value = !!newUser
    isGuest.value = !newUser
  }

  async function login(email: string, password: string, redirect?: string) {
    loading.value = true
    try {
      const data = await apiFetch<{
        data: { user: User; sessionId: string; redirectTo: string }
      }>('/auth/login', {
        method: 'POST',
        body: { email, password, redirect },
      })

      setUser(data.data.user, data.data.sessionId)
      lastVerifiedAt.value = Date.now()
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
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch (err) {
      console.error('Logout request failed', err)
    } finally {
      setUser(null)
      lastVerifiedAt.value = 0
      loading.value = false
    }
  }

  async function logoutAll(): Promise<{ success: boolean; error?: string }> {
    loading.value = true
    try {
      await apiFetch('/auth/logout-all', { method: 'POST', private: true })
      setUser(null)
      lastVerifiedAt.value = 0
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
        const resData = await apiFetch<{
          data: {
            user: User | null
            sessionId?: string | null
            isGuest?: boolean
          }
        }>('/auth', {
          method: 'POST',
          private: true,
        })

        setUser(resData.data.user, resData.data.sessionId ?? null)
        lastVerifiedAt.value = Date.now()
      } catch (err: any) {
        const status = err?.status
        // Preserve authenticated UI state on transient 503/network outages; clear on explicit 401/403 or guest load
        if (status === 401 || status === 403 || !user.value) {
          setUser(null)
          lastVerifiedAt.value = 0
        }
      } finally {
        loading.value = false
        authPromise = null
      }
    })()

    return authPromise
  }

  registerSessionExpiredHandler(nuxtApp, () => {
    setUser(null)
    lastVerifiedAt.value = 0
  })

  const isAdmin = computed(() => user.value?.role === 'admin' && (user.value?.status ?? 'active') === 'active')

  return {
    user,
    sessionId,
    isGuest,
    isAuthenticated,
    loading,
    isAdmin,
    login,
    logout,
    logoutAll,
    checkAuth,
    setUser,
  }
})
