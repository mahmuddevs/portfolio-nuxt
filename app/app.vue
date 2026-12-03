<script setup lang="ts">
const authStore = useAuthStore()
const themeStore = useThemeStore()

await callOnce('auth-init', () => authStore.checkAuth())
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster
    :theme="themeStore.activeTheme"
    position="top-right"
    rich-colors
    close-button
  />
</template>
