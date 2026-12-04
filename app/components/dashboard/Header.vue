<script lang="ts" setup>
import { PhList, PhMoonStars, PhSunDim } from '@phosphor-icons/vue'
import UserMenu from './UserMenu.vue'

defineProps<{
  isCollapsed: boolean
}>()

const emit = defineEmits<{
  'toggle-collapse': []
  'toggle-mobile': []
}>()

const theme = useThemeStore()
const route = useRoute()

const currentTitle = computed(() => {
  const pathname = route.path
  if (pathname === '/dashboard') return 'Dashboard'
  if (pathname.startsWith('/dashboard/projects/add')) return 'Add Project'
  if (pathname.startsWith('/dashboard/projects/edit')) return 'Edit Project'
  if (pathname.startsWith('/dashboard/projects')) return 'All Projects'
  if (pathname.startsWith('/dashboard/contacts')) return 'Contacts'
  if (pathname.startsWith('/dashboard/skills')) return 'Skills'
  if (pathname.startsWith('/dashboard/profile')) return 'Profile'
  if (pathname.startsWith('/dashboard/security')) return 'Security'
  if (pathname.startsWith('/dashboard/settings')) return 'Settings'
  return 'Dashboard'
})
</script>

<template>
  <header
    class="h-16 bg-background/95 backdrop-blur-md border-b border-border/15 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs"
  >
    <div class="flex items-center gap-3">
      <!-- Mobile hamburger button -->
      <button
        type="button"
        class="lg:hidden p-2 rounded-lg text-foreground/60 hover:text-foreground hover:bg-secondary/80 dark:hover:bg-white/5 cursor-pointer transition-colors"
        aria-label="Open sidebar"
        @click="emit('toggle-mobile')"
      >
        <PhList :size="20" />
      </button>

      <!-- Desktop hamburger toggle -->
      <button
        type="button"
        class="hidden lg:inline-flex p-2 rounded-lg text-foreground/60 hover:text-foreground hover:bg-secondary/80 dark:hover:bg-white/5 cursor-pointer transition-colors"
        aria-label="Toggle sidebar collapse"
        title="Toggle sidebar"
        @click="emit('toggle-collapse')"
      >
        <PhList :size="20" />
      </button>

      <h1 class="text-base font-semibold text-foreground tracking-tight leading-none">
        {{ currentTitle }}
      </h1>
    </div>

    <!-- Header Right Actions -->
    <div class="flex items-center gap-3 sm:gap-4">
      <!-- Theme Toggle -->
      <button
        type="button"
        class="size-9 inline-flex items-center justify-center rounded-lg border border-border/35 dark:border-white/15 bg-secondary/40 dark:bg-white/5 text-foreground/80 hover:text-foreground hover:bg-secondary dark:hover:bg-primary/40 hover:border-primary/50 transition-all cursor-pointer"
        aria-label="Toggle theme"
        @click="theme.toggle"
      >
        <PhMoonStars :size="18" class="dark:hidden" />
        <PhSunDim :size="18" class="hidden dark:block" />
      </button>

      <!-- User Avatar & Dropdown -->
      <UserMenu />
    </div>
  </header>
</template>
