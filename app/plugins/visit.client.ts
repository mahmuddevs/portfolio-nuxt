export default defineNuxtPlugin(() => {
  if (!import.meta.client) return

  const router = useRouter()
  let lastTrackedPath = ''

  const trackPath = (path: string) => {
    if (!path || path.startsWith('/dashboard') || path.startsWith('/admin')) {
      return
    }
    if (path === lastTrackedPath) return
    lastTrackedPath = path

    void $fetch('/api/visit', {
      method: 'POST',
      body: { path },
    }).catch(() => {
      // Best-effort analytics must never disrupt navigation
    })
  }

  trackPath(router.currentRoute.value.path)
  router.afterEach((to) => {
    trackPath(to.path)
  })
})
