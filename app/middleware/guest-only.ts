import { safeRedirect } from '../../shared/utils/redirect'

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore()

  await authStore.checkAuth({ force: import.meta.client })

  if (authStore.isAuthenticated && authStore.isAdmin) {
    return navigateTo(safeRedirect(to.query.redirect))
  }
})
