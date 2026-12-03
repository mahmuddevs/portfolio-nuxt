<script setup lang="ts">
import lightLogo from '~/assets/logo-light.png'
import darkLogo from '~/assets/logo-dark.png'

withDefaults(
  defineProps<{
    variant?: 'stacked' | 'horizontal'
  }>(),
  {
    variant: 'stacked',
  },
)
</script>

<template>
  <NuxtLink
    v-if="variant === 'horizontal'"
    to="/"
    class="inline-flex items-center gap-2.5 group min-w-0"
  >
    <img src="/favicon.svg" alt="Mahmud Rashid" class="h-8 w-8 shrink-0" />
    <span class="flex flex-col leading-none min-w-0">
      <span class="text-sm font-bold tracking-wider text-foreground group-hover:text-primary transition-colors truncate">
        MAHMUD
      </span>
      <span class="text-[9px] font-semibold tracking-[0.28em] text-primary mt-0.5 truncate">
        RASHID
      </span>
    </span>
  </NuxtLink>
  <NuxtLink v-else to="/">
    <img class="w-16 md:w-20 dark:hidden" :src="lightLogo" alt="Logo" />
    <img class="w-16 md:w-20 hidden dark:block" :src="darkLogo" alt="Logo" />
  </NuxtLink>
</template>
