<script lang="ts" setup>
import { PhLockKey, PhEnvelopeSimple, PhSignIn, PhArrowLeft, PhEye, PhEyeSlash } from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import { safeRedirect } from '../../shared/utils/redirect'

definePageMeta({
  layout: 'auth',
  middleware: ['guest-only'],
})

const route = useRoute()
const showPassword = ref(false)
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const fieldErrors = ref<Record<string, string>>({})
const isSubmitting = ref(false)

const authStore = useAuthStore()

const clearFieldError = (field: string) => {
  if (fieldErrors.value[field]) {
    const next = { ...fieldErrors.value }
    delete next[field]
    fieldErrors.value = next
  }
  errorMessage.value = ''
}

const handleLogin = async () => {
  errorMessage.value = ''
  fieldErrors.value = {}
  isSubmitting.value = true

  const redirectParam = typeof route.query.redirect === 'string' ? route.query.redirect : undefined
  const result = await authStore.login(email.value, password.value, redirectParam)
  isSubmitting.value = false

  if (result.success) {
    toast.success('Signed in successfully.')
    await navigateTo(result.redirectTo || safeRedirect(redirectParam))
  } else {
    if (result.errors) {
      fieldErrors.value = result.errors
    }
    errorMessage.value = result.error || 'Incorrect email or password.'
    toast.error(errorMessage.value)
  }
}
</script>

<template>
  <div
    class="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4 relative transition-colors duration-300"
  >
    <!-- Back to Home Link -->
    <NuxtLink
      to="/"
      class="absolute top-8 left-8 flex items-center gap-2 text-sm text-foreground/60 hover:text-primary transition-colors duration-300 font-sans"
    >
      <PhArrowLeft :size="18" />
      Back to Home
    </NuxtLink>

    <!-- Sleek, Glassmorphic Login Card -->
    <div
      class="w-full max-w-md bg-secondary/30 dark:bg-secondary/10 border border-border/20 p-8 sm:p-10 rounded-lg shadow-xl backdrop-blur-md space-y-8"
    >
      <div class="space-y-2 text-center">
        <h3 class="capitalize">Admin <span>Login</span></h3>
        <p class="text-sm text-foreground/60 font-sans">
          Access the dashboard to manage projects and settings.
        </p>
      </div>

      <form class="space-y-6" novalidate @submit.prevent="handleLogin">
        <!-- Error Alert -->
        <div
          v-if="errorMessage"
          class="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-md text-sm font-sans flex items-center gap-2"
        >
          <span class="w-2 h-2 rounded-full bg-red-500" />
          {{ errorMessage }}
        </div>

        <!-- Email Input -->
        <div class="space-y-2 text-left">
          <label for="email" class="text-sm font-medium text-foreground/80 font-sans flex items-center gap-2">
            <PhEnvelopeSimple :size="16" class="text-foreground/45" />
            Email <span class="text-primary">*</span>
          </label>
          <input
            id="email"
            v-model="email"
            type="email"
            placeholder="admin@example.com"
            class="w-full px-4 py-3 bg-secondary/30 dark:bg-secondary/20 border rounded-md focus:ring-1 focus:outline-hidden transition-all duration-300 font-sans text-sm text-foreground placeholder-foreground/30"
            :class="[fieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 focus:border-primary focus:ring-primary']"
            @input="clearFieldError('email')"
          />
          <p v-if="fieldErrors.email" class="text-xs text-red-400 font-sans">{{ fieldErrors.email }}</p>
        </div>

        <!-- Password Input -->
        <div class="space-y-2 text-left">
          <label for="password" class="text-sm font-medium text-foreground/80 font-sans flex items-center gap-2">
            <PhLockKey :size="16" class="text-foreground/45" />
            Password <span class="text-primary">*</span>
          </label>
          <div class="relative">
            <input
              id="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="••••••••"
              maxlength="128"
              class="w-full pl-4 pr-12 py-3 bg-secondary/30 dark:bg-secondary/20 border rounded-md focus:ring-1 focus:outline-hidden transition-all duration-300 font-sans text-sm text-foreground placeholder-foreground/30"
              :class="[fieldErrors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-border/20 focus:border-primary focus:ring-primary']"
              @input="clearFieldError('password')"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-0 pr-4 flex items-center text-foreground/60 hover:text-primary transition-colors duration-300 focus:outline-hidden cursor-pointer"
              title="Toggle password visibility"
              @click="showPassword = !showPassword"
            >
              <PhEyeSlash v-if="showPassword" :size="20" />
              <PhEye v-else :size="20" />
            </button>
          </div>
          <p v-if="fieldErrors.password" class="text-xs text-red-400 font-sans">{{ fieldErrors.password }}</p>
        </div>

        <!-- Submit Button -->
        <div class="pt-2">
          <CommonButton type="primary" :disabled="isSubmitting" class="w-full flex justify-center py-3">
            <span
              v-if="isSubmitting"
              class="animate-spin rounded-full size-5 border-2 border-white border-t-transparent mr-2"
            />
            <span>{{ isSubmitting ? 'Verifying...' : 'Sign In' }}</span>
            <template v-if="!isSubmitting" #posticon>
              <PhSignIn :size="18" class="group-hover:translate-x-1 transition-transform duration-300" />
            </template>
          </CommonButton>
        </div>
      </form>
    </div>
  </div>
</template>
