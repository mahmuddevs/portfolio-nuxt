export default defineNuxtRouteMiddleware(async () => {
  const authStore = useAuthStore()

  if (authStore.loading) {
    await authStore.checkAuth()
  }

  if (authStore.isAuthenticated && authStore.isAdmin) {
    return navigateTo('/dashboard')
  }
})
