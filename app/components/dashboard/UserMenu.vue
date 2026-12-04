<script lang="ts" setup>
import {
  PhSignOut,
  PhSquaresFour,
  PhUserCircle,
  PhShieldCheck,
} from '@phosphor-icons/vue'

const authStore = useAuthStore()
const route = useRoute()

const isOpen = ref(false)
const avatarLoadError = ref(false)
const menuRef = ref<HTMLElement | null>(null)

const avatarUrl = computed(() => authStore.user?.avatarUrl || null)

watch(avatarUrl, () => {
  avatarLoadError.value = false
})

const showAvatar = computed(() => Boolean(avatarUrl.value && !avatarLoadError.value))

watch(
  () => route.path,
  () => {
    isOpen.value = false
  },
)

const handleClickOutside = (event: MouseEvent) => {
  if (menuRef.value && !menuRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside)
})

const fullName = computed(() => {
  const user = authStore.user
  if (!user) return 'Administrator'
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`.trim()
  }
  return user.name || user.email.split('@')[0] || 'User'
})

const userInitials = computed(() => {
  const user = authStore.user
  if (!user) return 'A'
  if (user.firstName && user.lastName) {
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
  }
  if (user.name) {
    const parts = user.name.trim().split(/\s+/)
    if (parts[0] && parts[1]) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
    }
    return user.name.substring(0, 2).toUpperCase()
  }
  return user.email.substring(0, 2).toUpperCase()
})

const handleLogout = async () => {
  isOpen.value = false
  await authStore.logout()
  await navigateTo('/admin')
}
</script>

<template>
  <div ref="menuRef" class="relative">
    <button
      type="button"
      class="size-9 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs ring-2 ring-primary/15 hover:ring-primary/25 transition-all cursor-pointer overflow-hidden"
      :aria-expanded="isOpen"
      aria-label="User menu"
      @click="isOpen = !isOpen"
    >
      <img
        v-if="showAvatar"
        :src="avatarUrl!"
        :alt="fullName"
        class="h-full w-full object-cover"
        @error="avatarLoadError = true"
      />
      <span v-else>{{ userInitials }}</span>
    </button>

    <!-- Dropdown Menu -->
    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="transform scale-95 opacity-0"
      enter-to-class="transform scale-100 opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="transform scale-100 opacity-100"
      leave-to-class="transform scale-95 opacity-0"
    >
      <div
        v-if="isOpen"
        class="absolute inset-e-0 mt-2 w-56 bg-background rounded-2xl shadow-xl border border-border/15 dark:border-white/10 py-2 z-50"
      >
        <div class="px-4 py-2.5 border-b border-border/10 dark:border-white/10 flex items-center gap-3">
          <div
            class="size-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0 select-none overflow-hidden"
          >
            <img
              v-if="showAvatar"
              :src="avatarUrl!"
              :alt="fullName"
              class="h-full w-full object-cover"
              @error="avatarLoadError = true"
            />
            <span v-else>{{ userInitials }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-foreground truncate">
              {{ fullName }}
            </p>
            <p class="text-xs text-foreground/55 truncate">
              {{ authStore.user?.email }}
            </p>
          </div>
        </div>

        <div class="py-1">
          <NuxtLink
            to="/dashboard"
            class="flex items-center gap-2.5 px-4 py-2 text-xs text-foreground/85 hover:bg-secondary/70 dark:hover:bg-white/5 hover:text-foreground transition-colors"
            @click="isOpen = false"
          >
            <PhSquaresFour :size="15" class="text-foreground/50" />
            <span>Dashboard</span>
          </NuxtLink>

          <NuxtLink
            to="/dashboard/profile"
            class="flex items-center gap-2.5 px-4 py-2 text-xs text-foreground/85 hover:bg-secondary/70 dark:hover:bg-white/5 hover:text-foreground transition-colors"
            @click="isOpen = false"
          >
            <PhUserCircle :size="15" class="text-foreground/50" />
            <span>Profile</span>
          </NuxtLink>

          <NuxtLink
            to="/dashboard/security"
            class="flex items-center gap-2.5 px-4 py-2 text-xs text-foreground/85 hover:bg-secondary/70 dark:hover:bg-white/5 hover:text-foreground transition-colors"
            @click="isOpen = false"
          >
            <PhShieldCheck :size="15" class="text-foreground/50" />
            <span>Security &amp; Sessions</span>
          </NuxtLink>
        </div>

        <div class="pt-1 border-t border-border/10 dark:border-white/10">
          <button
            type="button"
            class="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-red-500 hover:bg-red-500/10 transition-colors text-left cursor-pointer"
            @click="handleLogout"
          >
            <PhSignOut :size="15" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>
