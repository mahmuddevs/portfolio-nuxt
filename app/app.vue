<script setup lang="ts">
import { buildThemeOverrideCss } from '../shared/utils/site-settings'

const authStore = useAuthStore()
const themeStore = useThemeStore()
const siteSettingsStore = useSiteSettingsStore()

await Promise.all([
  callOnce('auth-init', () => authStore.checkAuth()),
  callOnce('site-settings-init', () => siteSettingsStore.fetchSettings()),
])

const themeCss = computed(() => buildThemeOverrideCss(siteSettingsStore.settings))

useHead(() => {
  const faviconUrl = siteSettingsStore.settings.faviconUrl
  return {
    style: themeCss.value
      ? [
          {
            key: 'brand-theme-vars',
            innerHTML: themeCss.value,
            tagPriority: 'low',
          },
        ]
      : [],
    link: faviconUrl
      ? [
          { key: 'brand-favicon-icon', rel: 'icon', href: faviconUrl },
          { key: 'brand-favicon-shortcut', rel: 'shortcut icon', href: faviconUrl },
          { key: 'brand-favicon-apple', rel: 'apple-touch-icon', href: faviconUrl },
        ]
      : [],
  }
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster
    :theme="themeStore.activeTheme"
    position="top-right"
    :duration="4000"
    rich-colors
    close-button
  />
</template>
