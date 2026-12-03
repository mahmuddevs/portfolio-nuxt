<script setup lang="ts">
import lightLogo from '~/assets/logo-light.png'
import darkLogo from '~/assets/logo-dark.png'
</script>

<template>
  <NuxtLink to="/">
    <img class="w-16 md:w-20 dark:hidden" :src="lightLogo" alt="Logo" />
    <img class="w-16 md:w-20 hidden dark:block" :src="darkLogo" alt="Logo" />
  </NuxtLink>
</template>
