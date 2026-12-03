<script setup lang="ts">
definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
})
</script>

<template>
  <div>
    Dashboard Home Page
  </div>
</template>
