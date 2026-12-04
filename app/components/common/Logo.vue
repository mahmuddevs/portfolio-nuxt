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

const siteSettingsStore = useSiteSettingsStore()

const customLogoUrl = computed(() => siteSettingsStore.settings.logoUrl)
const iconLogoUrl = computed(() => siteSettingsStore.settings.faviconUrl || '/favicon.svg')
</script>

<template>
  <NuxtLink
    v-if="variant === 'horizontal'"
    to="/"
    class="inline-flex items-center gap-2.5 group min-w-0"
  >
    <img :src="iconLogoUrl" alt="Mahmud Rashid" class="h-8 w-8 shrink-0 object-contain rounded" />
    <span class="flex flex-col leading-none min-w-0">
      <span class="text-sm font-bold tracking-wider text-foreground group-hover:text-primary transition-colors truncate">
        MAHMUD
      </span>
      <span class="text-[9px] font-semibold tracking-[0.28em] text-primary mt-0.5 truncate">
        RASHID
      </span>
    </span>
  </NuxtLink>
  <NuxtLink v-else to="/" class="inline-flex items-center shrink-0 min-h-14 md:min-h-[73px]">
    <img
      v-if="customLogoUrl"
      class="h-9 md:h-11 w-auto max-w-40 object-contain"
      height="44"
      :src="customLogoUrl"
      alt="Logo"
    />
    <template v-else>
      <img class="w-16 md:w-20 h-auto dark:hidden" width="772" height="708" :src="lightLogo" alt="Logo" />
      <img class="w-16 md:w-20 h-auto hidden dark:block" width="772" height="708" :src="darkLogo" alt="Logo" />
    </template>
  </NuxtLink>
</template>
