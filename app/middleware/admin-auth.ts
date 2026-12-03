import { safeRedirect } from '../../shared/utils/redirect'

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore()

  // Layer 2 DB-backed validation on protected navigation (per playbook §5 / §11)
  await authStore.checkAuth({ force: import.meta.client })

  if (!authStore.isAuthenticated || !authStore.isAdmin) {
    const redirect = safeRedirect(to.fullPath, '')
    return navigateTo(redirect ? `/admin?redirect=${encodeURIComponent(redirect)}` : '/admin')
  }
})
