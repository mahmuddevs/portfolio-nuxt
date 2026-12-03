<script lang="ts" setup>
import { PhCheckCircle, PhLockKey, PhSpinner, PhUserCircle, PhX } from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import { apiFetch } from '~/utils/api'
import type { User } from '~/stores/auth'

definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
})

const authStore = useAuthStore()

// Profile state
const firstName = ref(authStore.user?.firstName || '')
const lastName = ref(authStore.user?.lastName || '')
const email = ref(authStore.user?.email || '')
const profilePassword = ref('')
const isSavingProfile = ref(false)
const profileError = ref('')
const profileSuccess = ref('')

watch(
  () => authStore.user,
  (u) => {
    if (u) {
      firstName.value = u.firstName || ''
      lastName.value = u.lastName || ''
      email.value = u.email || ''
    }
  },
  { immediate: true },
)

const isEmailChanged = computed(
  () => email.value.trim().toLowerCase() !== (authStore.user?.email || '').toLowerCase(),
)

const profileFieldErrors = ref<Record<string, string>>({})
const handleProfileSubmit = async () => {
  profileError.value = ''
  profileSuccess.value = ''
  profileFieldErrors.value = {}

  isSavingProfile.value = true
  try {
    const res = await apiFetch<{ message: string; data: { user: User } }>('/auth/profile', {
      method: 'PATCH',
      private: true,
      body: {
        firstName: firstName.value,
        lastName: lastName.value,
        email: email.value,
        ...(isEmailChanged.value ? { currentPassword: profilePassword.value } : {}),
      },
    })
    authStore.setUser(res.data.user, authStore.sessionId)
    profilePassword.value = ''
    profileSuccess.value = res.message || 'Profile updated successfully.'
    toast.success(profileSuccess.value)
  } catch (err: any) {
    if (err?.errors) profileFieldErrors.value = err.errors
    profileError.value = err?.message || 'Failed to update profile.'
    toast.error(profileError.value)
  } finally {
    isSavingProfile.value = false
  }
}

// Change password state
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const isChangingPassword = ref(false)
const passwordError = ref('')
const passwordSuccess = ref('')

const passwordChecklist = computed(() => [
  {
    id: 'length',
    label: '8–128 characters',
    passed: newPassword.value.length >= 8 && newPassword.value.length <= 128,
  },
  {
    id: 'uppercase',
    label: 'At least one uppercase letter',
    passed: /[A-Z]/.test(newPassword.value),
  },
  {
    id: 'special',
    label: 'At least one special character',
    passed: /[^A-Za-z0-9]/.test(newPassword.value),
  },
  {
    id: 'match',
    label: 'Matches confirmation',
    passed: newPassword.value.length > 0 && newPassword.value === confirmPassword.value,
  },
])

const passwordFieldErrors = ref<Record<string, string>>({})
const handleChangePassword = async () => {
  passwordError.value = ''
  passwordSuccess.value = ''
  passwordFieldErrors.value = {}

  isChangingPassword.value = true
  try {
    const res = await apiFetch<{ message: string; data: { sessionId: string } }>(
      '/auth/change-password',
      {
        method: 'POST',
        private: true,
        body: {
          currentPassword: currentPassword.value,
          newPassword: newPassword.value,
          confirmPassword: confirmPassword.value,
        },
      },
    )

    if (authStore.user) {
      authStore.setUser(authStore.user, res.data.sessionId)
    }

    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    passwordSuccess.value = res.message || 'Password updated successfully.'
    toast.success(passwordSuccess.value)
  } catch (err: any) {
    if (err?.errors) passwordFieldErrors.value = err.errors
    passwordError.value = err?.message || 'Failed to change password.'
    toast.error(passwordError.value)
  } finally {
    isChangingPassword.value = false
  }
}
</script>

<template>
  <div class="space-y-6 max-w-4xl">
    <div>
      <h4>Profile Settings</h4>
      <p class="text-sm text-foreground/50">
        Update your administrator profile details or rotate your password.
      </p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Profile Form -->
      <form
        novalidate
        class="p-6 rounded-xl bg-background/50 border border-border/10 dark:border-white/5 backdrop-blur-md shadow-lg space-y-5"
        @submit.prevent="handleProfileSubmit"
      >
        <div class="flex items-center gap-2.5">
          <PhUserCircle :size="20" class="text-primary" />
          <h6>Account Information</h6>
        </div>

        <div
          v-if="profileError"
          class="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center justify-between gap-2"
        >
          <span>{{ profileError }}</span>
          <button type="button" @click="profileError = ''">
            <PhX :size="14" />
          </button>
        </div>
        <div
          v-if="profileSuccess"
          class="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center justify-between gap-2"
        >
          <span>{{ profileSuccess }}</span>
          <button type="button" @click="profileSuccess = ''">
            <PhX :size="14" />
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              First Name
            </label>
            <input
              v-model="firstName"
              type="text"
              maxlength="64"
              class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
              :class="[profileFieldErrors.firstName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
              @input="delete profileFieldErrors.firstName"
            />
            <p v-if="profileFieldErrors.firstName" class="text-xs text-red-500">
              {{ profileFieldErrors.firstName }}
            </p>
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Last Name
            </label>
            <input
              v-model="lastName"
              type="text"
              maxlength="64"
              class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
              :class="[profileFieldErrors.lastName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
              @input="delete profileFieldErrors.lastName"
            />
            <p v-if="profileFieldErrors.lastName" class="text-xs text-red-500">
              {{ profileFieldErrors.lastName }}
            </p>
          </div>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Sign-In Email
          </label>
          <input
            v-model="email"
            type="email"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[profileFieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
            @input="delete profileFieldErrors.email"
          />
          <p v-if="profileFieldErrors.email" class="text-xs text-red-500">
            {{ profileFieldErrors.email }}
          </p>
        </div>

        <div v-if="isEmailChanged" class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Current Password (required to change email)
          </label>
          <input
            v-model="profilePassword"
            type="password"
            maxlength="128"
            placeholder="Enter your current password"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[profileFieldErrors.currentPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
            @input="delete profileFieldErrors.currentPassword"
          />
          <p v-if="profileFieldErrors.currentPassword" class="text-xs text-red-500">
            {{ profileFieldErrors.currentPassword }}
          </p>
        </div>

        <button
          type="submit"
          :disabled="isSavingProfile"
          class="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
        >
          <PhSpinner v-if="isSavingProfile" class="animate-spin" :size="16" />
          <span>{{ isSavingProfile ? 'Saving...' : 'Save Profile' }}</span>
        </button>
      </form>

      <!-- Change Password Form -->
      <form
        novalidate
        class="p-6 rounded-xl bg-background/50 border border-border/10 dark:border-white/5 backdrop-blur-md shadow-lg space-y-5"
        @submit.prevent="handleChangePassword"
      >
        <div class="flex items-center gap-2.5">
          <PhLockKey :size="20" class="text-primary" />
          <h6>Change Password</h6>
        </div>

        <div
          v-if="passwordError"
          class="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center justify-between gap-2"
        >
          <span>{{ passwordError }}</span>
          <button type="button" @click="passwordError = ''">
            <PhX :size="14" />
          </button>
        </div>
        <div
          v-if="passwordSuccess"
          class="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center justify-between gap-2"
        >
          <span>{{ passwordSuccess }}</span>
          <button type="button" @click="passwordSuccess = ''">
            <PhX :size="14" />
          </button>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Current Password
          </label>
          <input
            v-model="currentPassword"
            type="password"
            maxlength="128"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[passwordFieldErrors.currentPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
            @input="delete passwordFieldErrors.currentPassword"
          />
          <p v-if="passwordFieldErrors.currentPassword" class="text-xs text-red-500">
            {{ passwordFieldErrors.currentPassword }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            New Password
          </label>
          <input
            v-model="newPassword"
            type="password"
            maxlength="128"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[passwordFieldErrors.newPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
            @input="delete passwordFieldErrors.newPassword"
          />
          <p v-if="passwordFieldErrors.newPassword" class="text-xs text-red-500">
            {{ passwordFieldErrors.newPassword }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Confirm New Password
          </label>
          <input
            v-model="confirmPassword"
            type="password"
            maxlength="128"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[passwordFieldErrors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30']"
            @input="delete passwordFieldErrors.confirmPassword"
          />
          <p v-if="passwordFieldErrors.confirmPassword" class="text-xs text-red-500">
            {{ passwordFieldErrors.confirmPassword }}
          </p>
        </div>

        <ul class="space-y-1.5 text-xs">
          <li
            v-for="rule in passwordChecklist"
            :key="rule.id"
            class="flex items-center gap-2"
            :class="[rule.passed ? 'text-emerald-500' : 'text-foreground/45']"
          >
            <PhCheckCircle :size="14" />
            <span>{{ rule.label }}</span>
          </li>
        </ul>

        <button
          type="submit"
          :disabled="isChangingPassword"
          class="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
        >
          <PhSpinner v-if="isChangingPassword" class="animate-spin" :size="16" />
          <span>{{ isChangingPassword ? 'Updating...' : 'Update Password' }}</span>
        </button>
      </form>
    </div>
  </div>
</template>
