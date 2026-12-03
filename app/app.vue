<script setup lang="ts">
const authStore = useAuthStore()

await callOnce('auth-init', () => authStore.checkAuth())
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
