<script lang="ts" setup>
import {
  PhDesktop,
  PhSignOut,
  PhSpinner,
  PhTrash,
  PhWarning,
  PhX,
} from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import { apiFetch } from '~/utils/api'

interface SessionItem {
  id: string
  deviceName: string
  ip: string
  createdAt: string
  lastUsedAt: string
  idleExpiresAt: string
  absoluteExpiresAt: string
  isCurrent: boolean
}

definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
})

const authStore = useAuthStore()

const sessions = ref<SessionItem[]>([])
const isLoading = ref(true)
const isActing = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

type PendingAction =
  | { type: 'one'; session: SessionItem }
  | { type: 'others' }
  | { type: 'all' }

const pendingAction = ref<PendingAction | null>(null)

const loadSessions = async () => {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const res = await apiFetch<{ data: { sessions: SessionItem[] } }>('/auth/sessions', {
      method: 'GET',
      private: true,
    })
    sessions.value = res.data.sessions || []
  } catch (err: any) {
    errorMessage.value = err?.message || 'Failed to load active sessions.'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadSessions()
})

const otherSessionCount = computed(
  () => sessions.value.filter((s) => !s.isCurrent).length,
)

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

const confirmTitle = computed(() => {
  if (!pendingAction.value) return ''
  if (pendingAction.value.type === 'one') return 'Sign out this device?'
  if (pendingAction.value.type === 'others') return 'Sign out all other devices?'
  return 'Sign out everywhere?'
})

const confirmDescription = computed(() => {
  if (!pendingAction.value) return ''
  if (pendingAction.value.type === 'one') {
    return `This will immediately revoke the session for "${pendingAction.value.session.deviceName}" (${pendingAction.value.session.ip}).`
  }
  if (pendingAction.value.type === 'others') {
    return 'All other signed-in devices will be signed out immediately. This device will stay signed in.'
  }
  return 'This will revoke every active session including this device and redirect you to the sign-in page.'
})

const executeConfirmedAction = async () => {
  if (!pendingAction.value) return
  const action = pendingAction.value
  errorMessage.value = ''
  successMessage.value = ''
  isActing.value = true

  try {
    if (action.type === 'one') {
      await apiFetch(`/auth/sessions/${action.session.id}`, {
        method: 'DELETE',
        private: true,
      })
      pendingAction.value = null
      successMessage.value = 'Device signed out successfully.'
      toast.success(successMessage.value)
      await loadSessions()
    } else if (action.type === 'others') {
      await apiFetch('/auth/sessions/revoke-others', {
        method: 'POST',
        private: true,
      })
      pendingAction.value = null
      successMessage.value = 'All other devices have been signed out.'
      toast.success(successMessage.value)
      await loadSessions()
    } else {
      const res = await authStore.logoutAll()
      pendingAction.value = null
      if (!res.success) {
        errorMessage.value = res.error || 'Failed to sign out from all devices.'
        toast.error(errorMessage.value)
        return
      }
      toast.success('Signed out from all devices.')
      await navigateTo('/admin')
    }
  } catch (err: any) {
    pendingAction.value = null
    errorMessage.value = err?.message || 'Action failed. Please try again.'
    toast.error(errorMessage.value)
  } finally {
    isActing.value = false
  }
}
</script>

<template>
  <div class="space-y-6 max-w-4xl">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h4>Security &amp; Active Sessions</h4>
        <p class="text-sm text-foreground/50">
          Review signed-in devices and revoke access immediately when needed.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          :disabled="otherSessionCount === 0 || isLoading"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-secondary/40 hover:bg-secondary text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          @click="pendingAction = { type: 'others' }"
        >
          <PhSignOut :size="15" />
          <span>Sign Out Other Devices</span>
        </button>

        <button
          type="button"
          :disabled="isLoading"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-semibold shadow-sm shadow-red-500/20 transition-all cursor-pointer disabled:opacity-50"
          @click="pendingAction = { type: 'all' }"
        >
          <PhSignOut :size="15" />
          <span>Sign Out Everywhere</span>
        </button>
      </div>
    </div>

    <div
      v-if="errorMessage"
      class="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center justify-between"
    >
      <span>{{ errorMessage }}</span>
      <button type="button" @click="errorMessage = ''">
        <PhX :size="16" />
      </button>
    </div>

    <div
      v-if="successMessage"
      class="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-center justify-between"
    >
      <span>{{ successMessage }}</span>
      <button type="button" @click="successMessage = ''">
        <PhX :size="16" />
      </button>
    </div>

    <div
      class="p-6 rounded-xl bg-background/50 border border-border/10 dark:border-white/5 backdrop-blur-md shadow-lg space-y-4"
    >
      <div v-if="isLoading" class="flex items-center justify-center py-12 gap-2 text-sm text-foreground/60">
        <PhSpinner class="animate-spin text-primary" :size="18" />
        <span>Loading active sessions...</span>
      </div>

      <div v-else-if="sessions.length === 0" class="py-10 text-center text-sm text-foreground/50">
        No active sessions found.
      </div>

      <div v-else class="divide-y divide-border/10 dark:divide-white/5">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div class="flex items-start gap-3.5">
            <span class="p-2.5 rounded-lg bg-secondary/40 dark:bg-white/5 text-primary shrink-0">
              <PhDesktop :size="20" />
            </span>
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <p class="text-sm font-semibold">{{ session.deviceName }}</p>
                <span
                  v-if="session.isCurrent"
                  class="inline-flex items-center bg-primary/10 text-primary border border-primary/20 text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider"
                >
                  This Device
                </span>
              </div>
              <p class="text-xs text-foreground/55 font-mono">
                IP: {{ session.ip }}
              </p>
              <p class="text-[11px] text-foreground/45">
                Last used: {{ formatDate(session.lastUsedAt) }} · Signed in:
                {{ formatDate(session.createdAt) }}
              </p>
            </div>
          </div>

          <button
            v-if="!session.isCurrent"
            type="button"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-500/10 border border-red-500/20 transition-all cursor-pointer self-start sm:self-center"
            @click="pendingAction = { type: 'one', session }"
          >
            <PhTrash :size="14" />
            <span>Revoke</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Confirmation Modal -->
    <div
      v-if="pendingAction"
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        class="absolute inset-0 bg-black/60 backdrop-blur-sm"
        @click="!isActing && (pendingAction = null)"
      />
      <div
        class="relative bg-background border border-border/10 dark:border-white/5 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-6 z-10"
      >
        <div class="flex items-start gap-4">
          <span class="p-3 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 shrink-0">
            <PhWarning :size="24" />
          </span>
          <div class="space-y-1.5">
            <h6 class="font-bold leading-tight">{{ confirmTitle }}</h6>
            <p class="text-xs text-foreground/55 leading-relaxed">
              {{ confirmDescription }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3">
          <button
            type="button"
            :disabled="isActing"
            class="px-4 py-2 bg-secondary hover:bg-secondary/85 border border-border/10 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            @click="pendingAction = null"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="isActing"
            class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-semibold shadow-sm shadow-red-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            @click="executeConfirmedAction"
          >
            <PhSpinner v-if="isActing" class="animate-spin" :size="14" />
            <span>{{ isActing ? 'Processing...' : 'Confirm' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
