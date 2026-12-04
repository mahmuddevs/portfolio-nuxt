import {
  AUTH_BROADCAST_CHANNEL,
  type AuthBroadcastMessage,
} from '~/utils/api'
import { safeRedirect } from '../../shared/utils/redirect'

const MIN_LEAD_MS = 1_000
const MAX_LEAD_MS = 60_000

function computeRefreshDelayMs(expiresAt: number): number {
  const remaining = expiresAt - Date.now()
  if (remaining <= 0) return 0
  const lead = Math.max(MIN_LEAD_MS, Math.min(MAX_LEAD_MS, Math.floor(remaining * 0.2)))
  return Math.max(0, remaining - lead)
}

export default defineNuxtPlugin(() => {
  if (!import.meta.client) return

  const authStore = useAuthStore()
  const router = useRouter()
  let refreshTimer: ReturnType<typeof setTimeout> | null = null

  const clearRefreshTimer = () => {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer)
      refreshTimer = null
    }
  }

  const scheduleProactiveRefresh = () => {
    clearRefreshTimer()
    if (!authStore.isAuthenticated || !authStore.accessExpiresAt) return

    const delayMs = computeRefreshDelayMs(authStore.accessExpiresAt)
    refreshTimer = setTimeout(() => {
      if (authStore.isAuthenticated) {
        void authStore.refreshTokenSilently()
      }
    }, delayMs)
  }

  const refreshIfDue = () => {
    if (!authStore.isAuthenticated || !authStore.accessExpiresAt) return
    if (computeRefreshDelayMs(authStore.accessExpiresAt) === 0) {
      void authStore.refreshTokenSilently()
    }
  }

  watch(
    [() => authStore.isAuthenticated, () => authStore.accessExpiresAt],
    () => {
      scheduleProactiveRefresh()
    },
    { immediate: true },
  )

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refreshIfDue()
      }
    })
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refreshIfDue)
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL)
      channel.onmessage = ({ data }: MessageEvent<AuthBroadcastMessage>) => {
        if (!data || typeof data !== 'object') return
        if (data.type === 'refreshed') {
          authStore.applyRemoteRefresh(data.accessExpiresAt ?? null)
        } else if (data.type === 'signed-out') {
          clearRefreshTimer()
          authStore.clearLocalAuth()
          const currentPath = router.currentRoute.value.fullPath
          if (router.currentRoute.value.path.startsWith('/dashboard')) {
            const target = safeRedirect(currentPath, '')
            void navigateTo(target ? `/admin?redirect=${encodeURIComponent(target)}` : '/admin')
          }
        }
      }
    } catch {
      // Ignore BroadcastChannel unavailability
    }
  }
})
