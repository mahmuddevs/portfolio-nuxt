<script lang="ts" setup>
import {
  PhCamera,
  PhCheckCircle,
  PhEye,
  PhEyeSlash,
  PhFilePdf,
  PhLockKey,
  PhSpinner,
  PhTrash,
  PhUserCircle,
  PhX,
} from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import { apiFetch } from '~/utils/api'
import { renderPdfFirstPage } from '~/utils/pdf-preview'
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
const headline = ref(authStore.user?.headline || '')
const bio = ref(authStore.user?.bio || '')
const profilePassword = ref('')
const isSavingProfile = ref(false)
const profileError = ref('')
const profileSuccess = ref('')
const profileFieldErrors = ref<Record<string, string>>({})

// Avatar upload state
const avatarInputRef = ref<HTMLInputElement | null>(null)
const selectedAvatarFile = ref<File | null>(null)
const avatarObjectUrl = ref<string | null>(null)
const removeExistingAvatar = ref(false)

watch(
  selectedAvatarFile,
  (nextFile, _prev, onCleanup) => {
    if (avatarObjectUrl.value) {
      URL.revokeObjectURL(avatarObjectUrl.value)
      avatarObjectUrl.value = null
    }
    if (nextFile && import.meta.client) {
      const url = URL.createObjectURL(nextFile)
      avatarObjectUrl.value = url
      onCleanup(() => {
        URL.revokeObjectURL(url)
      })
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (avatarObjectUrl.value) {
    URL.revokeObjectURL(avatarObjectUrl.value)
    avatarObjectUrl.value = null
  }
})

// Resume PDF upload state
const selectedResumeFile = ref<File | null>(null)
const selectedResumePreview = ref<File | null>(null)
const isRenderingPdf = ref(false)
const removeExistingResume = ref(false)
const resumeError = ref('')

watch(
  () => authStore.user,
  (u) => {
    if (u) {
      firstName.value = u.firstName || ''
      lastName.value = u.lastName || ''
      email.value = u.email || ''
      headline.value = u.headline || ''
      bio.value = u.bio || ''
    }
  },
  { immediate: true },
)

const userInitials = computed(() => {
  const f = firstName.value.trim().charAt(0)
  const l = lastName.value.trim().charAt(0)
  return `${f}${l}`.toUpperCase() || authStore.user?.email?.substring(0, 2).toUpperCase() || 'A'
})

const displayedAvatarUrl = computed(() => {
  if (avatarObjectUrl.value) return avatarObjectUrl.value
  if (removeExistingAvatar.value) return null
  return authStore.user?.avatarUrl ?? null
})

const existingResumeUrl = computed(() =>
  removeExistingResume.value ? null : (authStore.user?.resumeUrl ?? null),
)

const existingResumePreviewUrl = computed(() =>
  removeExistingResume.value ? null : (authStore.user?.resumePreviewUrl ?? null),
)

const isEmailChanged = computed(
  () => email.value.trim().toLowerCase() !== (authStore.user?.email || '').toLowerCase(),
)

const handleAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  delete profileFieldErrors.value.avatar

  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
  if (!allowedTypes.has(file.type)) {
    profileFieldErrors.value.avatar = 'Photo must be a PNG, JPG, WEBP, or GIF image.'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    profileFieldErrors.value.avatar = 'Profile photo must be 5MB or smaller.'
    return
  }

  selectedAvatarFile.value = file
  removeExistingAvatar.value = false
}

const handleRemoveAvatar = () => {
  selectedAvatarFile.value = null
  removeExistingAvatar.value = true
  delete profileFieldErrors.value.avatar
}

const handleResumePick = async (file: File) => {
  resumeError.value = ''
  delete profileFieldErrors.value.resume

  const isPdfType =
    file.type.toLowerCase() === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdfType) {
    resumeError.value = 'Please choose a PDF file.'
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    resumeError.value = 'Resume PDF must be 10MB or smaller.'
    return
  }

  selectedResumeFile.value = file
  selectedResumePreview.value = null
  removeExistingResume.value = false
  isRenderingPdf.value = true

  try {
    selectedResumePreview.value = await renderPdfFirstPage(file)
  } catch (err) {
    console.error('Failed to render PDF preview:', err)
  } finally {
    isRenderingPdf.value = false
  }
}

const handleRemoveResume = () => {
  selectedResumeFile.value = null
  selectedResumePreview.value = null
  removeExistingResume.value = true
  resumeError.value = ''
  delete profileFieldErrors.value.resume
}

const handleProfileSubmit = async () => {
  profileError.value = ''
  profileSuccess.value = ''
  profileFieldErrors.value = {}
  resumeError.value = ''

  isSavingProfile.value = true
  try {
    const formData = new FormData()
    formData.append('firstName', firstName.value)
    formData.append('lastName', lastName.value)
    formData.append('email', email.value)
    formData.append('headline', headline.value)
    formData.append('bio', bio.value)

    if (isEmailChanged.value) {
      formData.append('currentPassword', profilePassword.value)
    }
    if (selectedAvatarFile.value) {
      formData.append('avatar', selectedAvatarFile.value)
    } else if (removeExistingAvatar.value) {
      formData.append('removeAvatar', 'true')
    }

    if (selectedResumeFile.value) {
      formData.append('resume', selectedResumeFile.value)
      if (selectedResumePreview.value) {
        formData.append('resumePreview', selectedResumePreview.value)
      }
    } else if (removeExistingResume.value) {
      formData.append('removeResume', 'true')
    }

    const res = await apiFetch<{ message: string; data: { user: User } }>('/auth/profile', {
      method: 'PATCH',
      private: true,
      body: formData,
    })

    authStore.setUser(res.data.user, authStore.sessionId)
    refreshNuxtData('public-resume')

    selectedAvatarFile.value = null
    removeExistingAvatar.value = false
    selectedResumeFile.value = null
    selectedResumePreview.value = null
    removeExistingResume.value = false
    profilePassword.value = ''
    profileSuccess.value = res.message || 'Profile updated successfully.'
    toast.success(profileSuccess.value)
  } catch (err: any) {
    if (err?.errors) {
      profileFieldErrors.value = err.errors
      if (err.errors.resume) resumeError.value = err.errors.resume
    }
    profileError.value = err?.message || 'Failed to update profile.'
    toast.error(profileError.value)
  } finally {
    isSavingProfile.value = false
  }
}

// Change password modal state
const isPasswordModalOpen = ref(false)
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const showCurrentPw = ref(false)
const showNewPw = ref(false)
const showConfirmPw = ref(false)
const isChangingPassword = ref(false)
const passwordError = ref('')
const passwordFieldErrors = ref<Record<string, string>>({})

const openPasswordModal = () => {
  passwordError.value = ''
  passwordFieldErrors.value = {}
  isPasswordModalOpen.value = true
}

const closePasswordModal = () => {
  if (isChangingPassword.value) return
  isPasswordModalOpen.value = false
  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  showCurrentPw.value = false
  showNewPw.value = false
  showConfirmPw.value = false
  passwordError.value = ''
  passwordFieldErrors.value = {}
}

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

const handleChangePassword = async () => {
  passwordError.value = ''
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

    toast.success(res.message || 'Password updated successfully.')
    isChangingPassword.value = false
    closePasswordModal()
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
  <div class="space-y-6">
    <div>
      <h4>Profile Settings</h4>
      <p class="text-sm text-foreground/55">
        Manage your profile photo, public resume PDF, and account details.
      </p>
    </div>

    <form novalidate class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" @submit.prevent="handleProfileSubmit">
      <!-- Left Column: Account Details & Photo -->
      <div
        class="lg:col-span-8 p-6 rounded-2xl bg-background/60 border border-border/15 dark:border-white/10 backdrop-blur-md shadow-xs space-y-6"
      >
        <div class="flex items-center gap-2.5 border-b border-border/10 dark:border-white/10 pb-3.5">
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

        <!-- Profile Avatar Picker -->
        <div class="flex flex-wrap items-center gap-4">
          <div
            class="relative size-20 rounded-full bg-primary/15 text-primary border border-border/20 dark:border-white/10 flex items-center justify-center font-bold text-xl overflow-hidden shrink-0"
          >
            <img
              v-if="displayedAvatarUrl"
              :src="displayedAvatarUrl"
              alt="Profile picture"
              class="h-full w-full object-cover"
            />
            <span v-else>{{ userInitials }}</span>
          </div>

          <div class="space-y-2 min-w-0 flex-1">
            <input
              ref="avatarInputRef"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              class="hidden"
              @change="handleAvatarChange"
            />

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg border border-border/20 dark:border-white/10 bg-background/80 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                @click="avatarInputRef?.click()"
              >
                <PhCamera :size="15" class="text-primary" />
                <span>{{ displayedAvatarUrl ? 'Change Photo' : 'Upload Photo' }}</span>
              </button>

              <button
                v-if="displayedAvatarUrl"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                @click="handleRemoveAvatar"
              >
                <PhTrash :size="14" />
                <span>Remove</span>
              </button>
            </div>

            <p class="text-xs text-foreground/55">
              Shown in your dashboard user menu. PNG, JPG, WEBP, or GIF up to 5MB.
            </p>
            <p v-if="profileFieldErrors.avatar" class="text-xs text-red-500">
              {{ profileFieldErrors.avatar }}
            </p>
          </div>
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
              :class="[
                profileFieldErrors.firstName
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                  : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
              ]"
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
              :class="[
                profileFieldErrors.lastName
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                  : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
              ]"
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
            :class="[
              profileFieldErrors.email
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
            ]"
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
            :class="[
              profileFieldErrors.currentPassword
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
            ]"
            @input="delete profileFieldErrors.currentPassword"
          />
          <p v-if="profileFieldErrors.currentPassword" class="text-xs text-red-500">
            {{ profileFieldErrors.currentPassword }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Professional Headline
          </label>
          <input
            v-model="headline"
            type="text"
            maxlength="120"
            placeholder="E.g., MERN Stack Developer"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[
              profileFieldErrors.headline
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
            ]"
            @input="delete profileFieldErrors.headline"
          />
          <p v-if="profileFieldErrors.headline" class="text-xs text-red-500">
            {{ profileFieldErrors.headline }}
          </p>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Short Bio
            </label>
            <span class="text-[11px] text-foreground/45">{{ bio.length }}/600</span>
          </div>
          <textarea
            v-model="bio"
            rows="3"
            maxlength="600"
            placeholder="Write a concise bio about your focus and stack..."
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm resize-y"
            :class="[
              profileFieldErrors.bio
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
            ]"
            @input="delete profileFieldErrors.bio"
          />
          <p v-if="profileFieldErrors.bio" class="text-xs text-red-500">
            {{ profileFieldErrors.bio }}
          </p>
        </div>

        <div class="pt-1">
          <button
            type="submit"
            :disabled="isSavingProfile || isRenderingPdf"
            class="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <PhSpinner v-if="isSavingProfile" class="animate-spin" :size="16" />
            <span>{{ isSavingProfile ? 'Saving Changes...' : 'Save Profile' }}</span>
          </button>
        </div>
      </div>

      <!-- Right Column: Resume Upload & Password Action -->
      <div class="lg:col-span-4 space-y-6">
        <div
          class="p-6 rounded-2xl bg-background/60 border border-border/15 dark:border-white/10 backdrop-blur-md shadow-xs space-y-5"
        >
          <div class="flex items-center gap-2.5 border-b border-border/10 dark:border-white/10 pb-3.5">
            <PhFilePdf :size="20" class="text-primary" />
            <h6>Resume / CV</h6>
          </div>

          <CommonPdfUpload
            id="profile-resume-upload"
            label="Resume Document"
            :file="selectedResumeFile"
            :preview="selectedResumePreview"
            :existing-url="existingResumeUrl"
            :existing-preview-url="existingResumePreviewUrl"
            :rendering="isRenderingPdf"
            :error="resumeError"
            :disabled="isSavingProfile"
            removable
            hint="Used by the public Resume button (falls back to default PDF if removed). Max 10MB."
            @pick="handleResumePick"
            @remove="handleRemoveResume"
          />
        </div>

        <div
          class="p-6 rounded-2xl bg-background/60 border border-border/15 dark:border-white/10 backdrop-blur-md shadow-xs space-y-4"
        >
          <div class="flex items-center gap-2.5">
            <PhLockKey :size="20" class="text-primary" />
            <h6>Password &amp; Access</h6>
          </div>
          <p class="text-xs text-foreground/60 leading-relaxed">
            Rotate your administrator password regularly. Updating your password signs out all other active devices.
          </p>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg border border-border/20 dark:border-white/10 bg-background/80 px-4 py-2 text-xs font-semibold text-foreground hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
            @click="openPasswordModal"
          >
            <PhLockKey :size="15" class="text-primary" />
            <span>Change Password</span>
          </button>
        </div>
      </div>
    </form>

    <!-- Change Password Modal -->
    <CommonModal
      :is-open="isPasswordModalOpen"
      size="md"
      title="Change Password"
      description="All other active sessions will be signed out after updating."
      :close-on-backdrop-click="!isChangingPassword"
      :close-on-escape="!isChangingPassword"
      :show-close-button="!isChangingPassword"
      @close="closePasswordModal"
    >
      <template #icon>
        <PhLockKey :size="18" class="text-primary" />
      </template>

      <form
        id="change-password-form"
        novalidate
        class="space-y-4"
        @submit.prevent="handleChangePassword"
      >
        <div
          v-if="passwordError"
          class="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center justify-between gap-2"
        >
          <span>{{ passwordError }}</span>
          <button type="button" @click="passwordError = ''">
            <PhX :size="14" />
          </button>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Current Password
          </label>
          <div class="relative">
            <input
              v-model="currentPassword"
              :type="showCurrentPw ? 'text' : 'password'"
              maxlength="128"
              class="w-full px-3 py-2.5 pe-10 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
              :class="[
                passwordFieldErrors.currentPassword
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                  : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
              ]"
              @input="delete passwordFieldErrors.currentPassword"
            />
            <button
              type="button"
              tabindex="-1"
              class="absolute inset-y-0 inset-e-0 px-3 text-foreground/45 hover:text-foreground"
              @click="showCurrentPw = !showCurrentPw"
            >
              <PhEyeSlash v-if="showCurrentPw" :size="16" />
              <PhEye v-else :size="16" />
            </button>
          </div>
          <p v-if="passwordFieldErrors.currentPassword" class="text-xs text-red-500">
            {{ passwordFieldErrors.currentPassword }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            New Password
          </label>
          <div class="relative">
            <input
              v-model="newPassword"
              :type="showNewPw ? 'text' : 'password'"
              maxlength="128"
              class="w-full px-3 py-2.5 pe-10 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
              :class="[
                passwordFieldErrors.newPassword
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                  : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
              ]"
              @input="delete passwordFieldErrors.newPassword"
            />
            <button
              type="button"
              tabindex="-1"
              class="absolute inset-y-0 inset-e-0 px-3 text-foreground/45 hover:text-foreground"
              @click="showNewPw = !showNewPw"
            >
              <PhEyeSlash v-if="showNewPw" :size="16" />
              <PhEye v-else :size="16" />
            </button>
          </div>
          <p v-if="passwordFieldErrors.newPassword" class="text-xs text-red-500">
            {{ passwordFieldErrors.newPassword }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Confirm New Password
          </label>
          <div class="relative">
            <input
              v-model="confirmPassword"
              :type="showConfirmPw ? 'text' : 'password'"
              maxlength="128"
              class="w-full px-3 py-2.5 pe-10 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
              :class="[
                passwordFieldErrors.confirmPassword
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                  : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
              ]"
              @input="delete passwordFieldErrors.confirmPassword"
            />
            <button
              type="button"
              tabindex="-1"
              class="absolute inset-y-0 inset-e-0 px-3 text-foreground/45 hover:text-foreground"
              @click="showConfirmPw = !showConfirmPw"
            >
              <PhEyeSlash v-if="showConfirmPw" :size="16" />
              <PhEye v-else :size="16" />
            </button>
          </div>
          <p v-if="passwordFieldErrors.confirmPassword" class="text-xs text-red-500">
            {{ passwordFieldErrors.confirmPassword }}
          </p>
        </div>

        <ul class="space-y-1.5 pt-1 text-xs">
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
      </form>

      <template #footer>
        <button
          type="button"
          :disabled="isChangingPassword"
          class="px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 text-xs sm:text-sm font-medium text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
          @click="closePasswordModal"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="change-password-form"
          :disabled="isChangingPassword"
          class="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
        >
          <PhSpinner v-if="isChangingPassword" class="animate-spin" :size="15" />
          <span>{{ isChangingPassword ? 'Updating...' : 'Update Password' }}</span>
        </button>
      </template>
    </CommonModal>
  </div>
</template>
