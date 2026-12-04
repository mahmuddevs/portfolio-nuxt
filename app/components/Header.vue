<script setup lang="ts">
import {
  PhMoonStars,
  PhSunDim,
  PhHouse,
  PhFolderOpen,
  PhEnvelope,
  PhList,
  PhDownloadSimple,
  PhLayout,
} from '@phosphor-icons/vue'

const theme = useThemeStore()
const authStore = useAuthStore()
const isMenuOpen = ref(false)

const { data: resumeData } = useApiQuery<{ resumeUrl: string | null }>({
  key: 'public-resume',
  url: '/public/resume',
})

const resumeUrl = computed(() => resumeData.value?.resumeUrl || '/resume_of_mahmud_rashid.pdf')
const isLocalResume = computed(() => resumeUrl.value.startsWith('/'))

const menuItems = computed(() => {
  const items = [
    { label: 'Home', path: '/', icon: PhHouse },
    { label: 'Projects', path: '/projects', icon: PhFolderOpen },
    { label: 'Contact', path: '/contact', icon: PhEnvelope },
  ]

  if (authStore.isAuthenticated && authStore.isAdmin) {
    items.push({ label: 'Dashboard', path: '/dashboard', icon: PhLayout })
  }

  return items
})
</script>

<template>
  <header
    class="sticky top-0 z-35 w-full bg-background/80 backdrop-blur-md border-b border-border/10 dark:border-white/5 transition-all duration-300"
  >
    <div class="cont flex items-center justify-between py-4">
      <CommonLogo />
      <nav class="flex items-center gap-4">
        <ul class="hidden md:flex items-center gap-4">
          <li v-for="item in menuItems" :key="item.path">
            <NuxtLink :to="item.path">{{ item.label }}</NuxtLink>
          </li>
        </ul>
        <a
          :href="resumeUrl"
          :download="isLocalResume ? '' : undefined"
          :target="isLocalResume ? undefined : '_blank'"
          :rel="isLocalResume ? undefined : 'noopener noreferrer'"
          class="hidden md:flex items-center gap-2 px-4 py-2 bg-primary text-white hover:bg-primary/90 hover:shadow-md hover:shadow-primary/30 text-sm font-semibold rounded-md transition-all duration-300 ease-in-out border border-primary"
        >
          <span>Resume</span>
          <PhDownloadSimple :size="16" />
        </a>
        <button
          class="p-2 rounded-md hover:bg-secondary dark:hover:bg-primary/40 transition-colors md:border icon-center"
          aria-label="Toggle Theme"
          @click="theme.toggle"
        >
          <PhMoonStars :size="20" class="dark:hidden" />
          <PhSunDim :size="20" class="hidden dark:block" />
        </button>
        <button
          class="md:hidden p-2 rounded-md hover:bg-secondary dark:hover:bg-primary/40 transition-colors"
          aria-label="Open menu"
          @click="isMenuOpen = true"
        >
          <PhList :size="24" />
        </button>
      </nav>
    </div>
  </header>
  <MobileMenu
    :items="menuItems"
    :is-open="isMenuOpen"
    :resume-url="resumeUrl"
    @close="isMenuOpen = false"
  />
</template>
