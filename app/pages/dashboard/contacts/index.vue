<script lang="ts" setup>
import {
  PhCheck,
  PhDotsThreeVertical,
  PhEnvelopeOpen,
  PhEye,
  PhPencil,
  PhPlus,
  PhSpinner,
  PhTrash,
  PhWarning,
  PhX,
} from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import type { Contact, ContactsResponse, ContactStatus } from '~/types/contacts'
import { apiFetch } from '~/utils/api'

definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
})

const route = useRoute()
const currentPage = ref(1)
const limit = 10
const searchTerm = computed(() =>
  typeof route.query.search === 'string' ? route.query.search.trim() : '',
)

const VALID_STATUSES: ContactStatus[] = ['unread', 'read', 'replied', 'archived']
const statusFilter = computed<'' | ContactStatus>(() => {
  const raw = typeof route.query.status === 'string' ? route.query.status.trim() : ''
  return VALID_STATUSES.includes(raw as ContactStatus) ? (raw as ContactStatus) : ''
})

const statusFilterOptions = [
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
  { value: 'replied', label: 'Replied' },
  { value: 'archived', label: 'Archived' },
]

watch([searchTerm, statusFilter], () => {
  currentPage.value = 1
})

const {
  data: responseData,
  isLoading,
  refetch,
} = useApiQuery<ContactsResponse>({
  key: computed(
    () => `dashboard-contacts-${currentPage.value}-${statusFilter.value || 'all'}-${searchTerm.value}`,
  ),
  url: '/contact',
  isPrivate: true,
  queryParams: () => ({
    page: currentPage.value,
    limit,
    sort: '-createdAt',
    ...(searchTerm.value ? { searchTerm: searchTerm.value } : {}),
    ...(statusFilter.value ? { status: statusFilter.value } : {}),
  }),
  watch: [currentPage, statusFilter, searchTerm],
})

const statusStyles: Record<ContactStatus, string> = {
  unread: 'bg-primary/10 text-primary border-primary/25',
  read: 'bg-secondary/50 text-foreground/70 border-border/15',
  replied: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
  archived: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
}

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}

// Create Modal
const showCreateModal = ref(false)
const createForm = useForm({
  initialValues: () => ({
    name: '',
    email: '',
    subject: '',
    message: '',
    status: 'unread' as ContactStatus,
    notes: '',
  }),
  onSubmit: async (payload) => {
    return await apiFetch('/contact', {
      method: 'POST',
      private: true,
      body: payload,
    })
  },
  successMessage: 'Contact message created.',
  errorMessage: 'Failed to create contact message.',
  resetOnSuccess: true,
  onSuccess: async () => {
    showCreateModal.value = false
    await refetch()
  },
})

const openCreateModal = () => {
  createForm.reset()
  showCreateModal.value = true
}

// View / Edit Modal
const showEditModal = ref(false)
const selectedContact = ref<Contact | null>(null)
const editForm = useForm({
  initialValues: () => ({
    name: '',
    email: '',
    subject: '',
    message: '',
    status: 'unread' as ContactStatus,
    notes: '',
  }),
  onSubmit: async (payload) => {
    if (!selectedContact.value) return
    return await apiFetch(`/contact/${selectedContact.value._id}`, {
      method: 'PATCH',
      private: true,
      body: payload,
    })
  },
  successMessage: 'Contact updated successfully.',
  errorMessage: 'Failed to update contact.',
  onSuccess: async () => {
    showEditModal.value = false
    selectedContact.value = null
    await refetch()
  },
})

const openEditModal = async (contact: Contact, markReadIfUnread = false) => {
  selectedContact.value = contact
  const initialStatus: ContactStatus =
    markReadIfUnread && contact.status === 'unread' ? 'read' : contact.status

  editForm.reset({
    name: contact.name,
    email: contact.email,
    subject: contact.subject,
    message: contact.message,
    status: initialStatus,
    notes: contact.notes || '',
  })
  showEditModal.value = true

  if (markReadIfUnread && contact.status === 'unread') {
    try {
      await apiFetch(`/contact/${contact._id}`, {
        method: 'PATCH',
        private: true,
        body: { status: 'read' },
      })
      await refetch()
    } catch {
      // Non-fatal if background mark-read fails
    }
  }
}

// Quick status update & 3-dot status menu
const updatingId = ref<string | null>(null)
const statusMenuContact = ref<Contact | null>(null)
const statusMenuAnchor = ref<{ top: number; bottom: number; right: number } | null>(null)
const statusMenuRef = ref<HTMLElement | null>(null)

const closeStatusMenu = () => {
  statusMenuContact.value = null
  statusMenuAnchor.value = null
}

const toggleStatusMenu = (event: MouseEvent, contact: Contact) => {
  if (statusMenuContact.value?._id === contact._id) {
    closeStatusMenu()
    return
  }
  const btn = event.currentTarget as HTMLElement
  const rect = btn.getBoundingClientRect()
  statusMenuContact.value = contact
  statusMenuAnchor.value = {
    top: rect.top,
    bottom: rect.bottom,
    right: rect.right,
  }
}

const statusMenuStyle = computed(() => {
  if (!statusMenuAnchor.value || !import.meta.client) return {}
  const menuHeight = 180
  const openUp =
    window.innerHeight - statusMenuAnchor.value.bottom - 12 < menuHeight &&
    statusMenuAnchor.value.top > menuHeight
  return {
    right: `${Math.max(12, window.innerWidth - statusMenuAnchor.value.right)}px`,
    ...(openUp
      ? { bottom: `${window.innerHeight - statusMenuAnchor.value.top + 6}px` }
      : { top: `${statusMenuAnchor.value.bottom + 6}px` }),
  }
})

const handleStatusMenuOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (target?.closest('[data-status-menu-trigger]')) return
  if (statusMenuRef.value && !statusMenuRef.value.contains(target as Node)) {
    closeStatusMenu()
  }
}

const handleStatusMenuKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeStatusMenu()
}

watch(statusMenuContact, (open) => {
  if (!import.meta.client) return
  if (open) {
    document.addEventListener('mousedown', handleStatusMenuOutside)
    window.addEventListener('keydown', handleStatusMenuKey)
    window.addEventListener('scroll', closeStatusMenu, true)
    window.addEventListener('resize', closeStatusMenu)
  } else {
    document.removeEventListener('mousedown', handleStatusMenuOutside)
    window.removeEventListener('keydown', handleStatusMenuKey)
    window.removeEventListener('scroll', closeStatusMenu, true)
    window.removeEventListener('resize', closeStatusMenu)
  }
})

onUnmounted(() => {
  if (!import.meta.client) return
  document.removeEventListener('mousedown', handleStatusMenuOutside)
  window.removeEventListener('keydown', handleStatusMenuKey)
  window.removeEventListener('scroll', closeStatusMenu, true)
  window.removeEventListener('resize', closeStatusMenu)
})

const updateQuickStatus = async (contact: Contact, nextStatus: ContactStatus) => {
  closeStatusMenu()
  if (contact.status === nextStatus) return
  updatingId.value = contact._id
  try {
    await apiFetch(`/contact/${contact._id}`, {
      method: 'PATCH',
      private: true,
      body: { status: nextStatus },
    })
    toast.success(`Marked as ${nextStatus}.`)
    await refetch()
  } catch (err: any) {
    toast.error(err?.message || 'Failed to update contact status.')
  } finally {
    updatingId.value = null
  }
}

// Delete Modal
const showDeleteModal = ref(false)
const contactToDelete = ref<Contact | null>(null)
const isDeleting = ref(false)

const openDeleteModal = (contact: Contact) => {
  contactToDelete.value = contact
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  if (!contactToDelete.value) return
  isDeleting.value = true
  try {
    await apiFetch(`/contact/${contactToDelete.value._id}`, {
      method: 'DELETE',
      private: true,
    })
    toast.success('Contact deleted successfully.')
    showDeleteModal.value = false
    contactToDelete.value = null

    if (responseData.value?.contacts?.length === 1 && currentPage.value > 1) {
      currentPage.value -= 1
    } else {
      await refetch()
    }
  } catch (err: any) {
    toast.error(err?.message || 'Failed to delete contact.')
    showDeleteModal.value = false
    contactToDelete.value = null
  } finally {
    isDeleting.value = false
  }
}

const handlePageChange = (page: number) => {
  currentPage.value = page
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2.5">
          <h4>Contact Messages</h4>
          <span
            v-if="responseData?.unreadCount"
            class="inline-flex items-center bg-primary/15 text-primary border border-primary/25 text-xs px-2.5 py-0.5 rounded-full font-semibold"
          >
            {{ responseData.unreadCount }} unread
          </span>
        </div>
        <p class="text-sm text-foreground/50">
          Review inquiries, track reply status, and manage contact entries.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 hover:shadow-md transition-all cursor-pointer"
        @click="openCreateModal"
      >
        <PhPlus :size="18" />
        <span>Add Contact</span>
      </button>
    </div>

    <!-- Filters Bar (Right-aligned) -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
      <CommonSearchField placeholder="Search name, email, subject..." />

      <CommonFilterSelect
        param-name="status"
        prefix="Status:"
        default-option-label="All"
        :options="statusFilterOptions"
        class-name="w-full sm:w-48"
      />
    </div>

    <!-- Table Card -->
    <div
      class="p-6 rounded-xl bg-background/50 border border-border/10 dark:border-white/5 backdrop-blur-md shadow-lg overflow-hidden"
    >
      <div v-if="isLoading" class="space-y-4">
        <div
          v-for="i in 5"
          :key="i"
          class="flex gap-4 items-center py-4 border-b border-border/10"
        >
          <div class="flex-1 space-y-2">
            <div class="h-4 bg-secondary/30 dark:bg-white/5 rounded w-1/3 animate-pulse" />
            <div class="h-3 bg-secondary/30 dark:bg-white/5 rounded w-1/4 animate-pulse" />
          </div>
          <div class="w-24 h-4 bg-secondary/30 dark:bg-white/5 rounded animate-pulse" />
          <div class="w-20 h-6 bg-secondary/30 dark:bg-white/5 rounded animate-pulse" />
        </div>
      </div>

      <div
        v-else-if="!responseData?.contacts || responseData.contacts.length === 0"
        class="flex flex-col items-center justify-center py-16 text-center space-y-3"
      >
        <div class="p-4 rounded-full bg-secondary/40 text-foreground/50 border border-border/10">
          <PhEnvelopeOpen :size="36" />
        </div>
        <div class="max-w-md">
          <h6>No Contact Messages</h6>
          <p class="text-xs text-foreground/50 mt-1">
            Messages submitted via your contact page or created here will appear in this list.
          </p>
        </div>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-190">
          <thead>
            <tr
              class="border-b border-border/10 text-foreground/50 text-[11px] font-semibold uppercase tracking-wider"
            >
              <th class="pb-3 pl-1">Sender</th>
              <th class="pb-3">Subject</th>
              <th class="pb-3 text-center">Status</th>
              <th class="pb-3">Received</th>
              <th class="pb-3 pr-1 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border/10">
            <tr
              v-for="contact in responseData.contacts"
              :key="contact._id"
              class="group hover:bg-secondary/20 dark:hover:bg-white/2 transition-colors"
            >
              <td class="py-4 pl-1">
                <button
                  type="button"
                  class="text-left cursor-pointer hover:text-primary transition-colors"
                  @click="openEditModal(contact, true)"
                >
                  <p class="text-sm font-semibold">{{ contact.name }}</p>
                  <p class="text-xs text-foreground/50 font-mono">{{ contact.email }}</p>
                </button>
              </td>
              <td class="py-4 max-w-xs">
                <p class="text-sm font-medium truncate">{{ contact.subject }}</p>
                <p class="text-xs text-foreground/50 truncate">{{ contact.message }}</p>
              </td>
              <td class="py-4 text-center whitespace-nowrap">
                <span
                  class="inline-flex items-center text-[10px] px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider border"
                  :class="statusStyles[contact.status]"
                >
                  {{ contact.status }}
                </span>
              </td>
              <td class="py-4 text-xs text-foreground/60 whitespace-nowrap">
                {{ formatDate(contact.createdAt) }}
              </td>
              <td class="py-4 pr-1 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <button
                    type="button"
                    class="p-2 rounded-lg text-foreground/60 hover:text-foreground hover:bg-secondary border border-transparent hover:border-border/10 transition-all cursor-pointer"
                    title="View / Edit"
                    @click="openEditModal(contact, true)"
                  >
                    <PhEye :size="16" />
                  </button>
                  <button
                    type="button"
                    class="p-2 rounded-lg text-foreground/60 hover:text-primary hover:bg-primary/10 border border-transparent hover:border-primary/20 transition-all cursor-pointer"
                    title="Edit Contact"
                    @click="openEditModal(contact, false)"
                  >
                    <PhPencil :size="16" />
                  </button>
                  <button
                    type="button"
                    class="p-2 rounded-lg text-foreground/60 hover:text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/25 transition-all cursor-pointer"
                    title="Delete Contact"
                    @click="openDeleteModal(contact)"
                  >
                    <PhTrash :size="16" />
                  </button>
                  <button
                    type="button"
                    data-status-menu-trigger
                    :disabled="updatingId === contact._id"
                    class="p-2 rounded-lg text-foreground/60 hover:text-foreground hover:bg-secondary border border-transparent hover:border-border/10 transition-all cursor-pointer disabled:opacity-50"
                    title="Change Status"
                    @click="toggleStatusMenu($event, contact)"
                  >
                    <PhSpinner v-if="updatingId === contact._id" :size="16" class="animate-spin text-primary" />
                    <PhDotsThreeVertical v-else :size="16" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="responseData?.meta && responseData.meta.totalPages > 1" class="pt-6">
        <CommonPagination
          :current-page="currentPage"
          :total-pages="responseData.meta.totalPages"
          @page-change="handlePageChange"
        />
      </div>
    </div>

    <!-- Portalled 3-Dot Status Menu -->
    <Teleport to="body">
      <div
        v-if="statusMenuContact && statusMenuAnchor"
        ref="statusMenuRef"
        :style="statusMenuStyle"
        class="fixed z-110 w-44 rounded-xl bg-background border border-border/20 dark:border-white/10 shadow-2xl p-1.5 space-y-0.5"
      >
        <p class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground/45">
          Change Status
        </p>
        <button
          v-for="opt in statusFilterOptions"
          :key="opt.value"
          type="button"
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          :class="[
            statusMenuContact.status === opt.value
              ? 'bg-primary/10 text-primary font-semibold'
              : 'text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 hover:text-foreground',
          ]"
          @click="updateQuickStatus(statusMenuContact, opt.value as ContactStatus)"
        >
          <span>{{ opt.label }}</span>
          <PhCheck v-if="statusMenuContact.status === opt.value" :size="13" class="text-primary" />
        </button>
      </div>
    </Teleport>

    <!-- Create Contact Modal -->
    <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        class="absolute inset-0 bg-black/60 backdrop-blur-sm"
        @click="!createForm.isSubmitting.value && (showCreateModal = false)"
      />
      <form
        novalidate
        class="relative bg-background border border-border/10 dark:border-white/10 rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden z-10"
        @submit.prevent="createForm.handleSubmit"
      >
        <div class="flex items-center justify-between p-5 border-b border-border/10 bg-secondary/20">
          <h6 class="font-bold">Add Contact Entry</h6>
          <button
            type="button"
            class="p-1.5 rounded-lg hover:bg-secondary text-foreground/50 hover:text-foreground cursor-pointer"
            @click="showCreateModal = false"
          >
            <PhX :size="18" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Name *
              </label>
              <input
                v-model="createForm.values.name"
                type="text"
                class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none"
                :class="[
                  createForm.errors.value.name
                    ? 'border-red-500'
                    : 'border-border/20 dark:border-white/10 focus:border-primary',
                ]"
                @input="createForm.clearFieldError('name')"
              />
              <p v-if="createForm.errors.value.name" class="text-xs text-red-500">
                {{ createForm.errors.value.name }}
              </p>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Email *
              </label>
              <input
                v-model="createForm.values.email"
                type="email"
                class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none"
                :class="[
                  createForm.errors.value.email
                    ? 'border-red-500'
                    : 'border-border/20 dark:border-white/10 focus:border-primary',
                ]"
                @input="createForm.clearFieldError('email')"
              />
              <p v-if="createForm.errors.value.email" class="text-xs text-red-500">
                {{ createForm.errors.value.email }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Subject *
              </label>
              <input
                v-model="createForm.values.subject"
                type="text"
                class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none"
                :class="[
                  createForm.errors.value.subject
                    ? 'border-red-500'
                    : 'border-border/20 dark:border-white/10 focus:border-primary',
                ]"
                @input="createForm.clearFieldError('subject')"
              />
              <p v-if="createForm.errors.value.subject" class="text-xs text-red-500">
                {{ createForm.errors.value.subject }}
              </p>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Status
              </label>
              <select
                v-model="createForm.values.status"
                class="w-full px-3 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background text-sm focus:outline-none focus:border-primary"
              >
                <option value="unread">Unread</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Message *
            </label>
            <textarea
              v-model="createForm.values.message"
              rows="4"
              class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none resize-none"
              :class="[
                createForm.errors.value.message
                  ? 'border-red-500'
                  : 'border-border/20 dark:border-white/10 focus:border-primary',
              ]"
              @input="createForm.clearFieldError('message')"
            />
            <p v-if="createForm.errors.value.message" class="text-xs text-red-500">
              {{ createForm.errors.value.message }}
            </p>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Internal Notes
            </label>
            <textarea
              v-model="createForm.values.notes"
              rows="2"
              class="w-full px-3 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background/50 text-sm focus:outline-none focus:border-primary resize-none"
              @input="createForm.clearFieldError('notes')"
            />
            <p v-if="createForm.errors.value.notes" class="text-xs text-red-500">
              {{ createForm.errors.value.notes }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 p-5 border-t border-border/10 bg-secondary/10">
          <button
            type="button"
            :disabled="createForm.isSubmitting.value"
            class="px-4 py-2 bg-secondary hover:bg-secondary/85 border border-border/10 rounded-lg text-xs font-semibold cursor-pointer"
            @click="showCreateModal = false"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="createForm.isSubmitting.value"
            class="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <PhSpinner v-if="createForm.isSubmitting.value" class="animate-spin" :size="14" />
            <span>{{ createForm.isSubmitting.value ? 'Creating...' : 'Create Contact' }}</span>
          </button>
        </div>
      </form>
    </div>

    <!-- View / Edit Contact Modal -->
    <div v-if="showEditModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        class="absolute inset-0 bg-black/60 backdrop-blur-sm"
        @click="!editForm.isSubmitting.value && (showEditModal = false)"
      />
      <form
        novalidate
        class="relative bg-background border border-border/10 dark:border-white/10 rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden z-10"
        @submit.prevent="editForm.handleSubmit"
      >
        <div class="flex items-center justify-between p-5 border-b border-border/10 bg-secondary/20">
          <div>
            <h6 class="font-bold">Contact Details</h6>
            <p v-if="selectedContact" class="text-[11px] text-foreground/45">
              Received {{ formatDate(selectedContact.createdAt) }}
              <span v-if="selectedContact.ip"> · IP: {{ selectedContact.ip }}</span>
            </p>
          </div>
          <button
            type="button"
            class="p-1.5 rounded-lg hover:bg-secondary text-foreground/50 hover:text-foreground cursor-pointer"
            @click="showEditModal = false"
          >
            <PhX :size="18" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Name *
              </label>
              <input
                v-model="editForm.values.name"
                type="text"
                class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none"
                :class="[
                  editForm.errors.value.name
                    ? 'border-red-500'
                    : 'border-border/20 dark:border-white/10 focus:border-primary',
                ]"
                @input="editForm.clearFieldError('name')"
              />
              <p v-if="editForm.errors.value.name" class="text-xs text-red-500">
                {{ editForm.errors.value.name }}
              </p>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Email *
              </label>
              <input
                v-model="editForm.values.email"
                type="email"
                class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none"
                :class="[
                  editForm.errors.value.email
                    ? 'border-red-500'
                    : 'border-border/20 dark:border-white/10 focus:border-primary',
                ]"
                @input="editForm.clearFieldError('email')"
              />
              <p v-if="editForm.errors.value.email" class="text-xs text-red-500">
                {{ editForm.errors.value.email }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Subject *
              </label>
              <input
                v-model="editForm.values.subject"
                type="text"
                class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none"
                :class="[
                  editForm.errors.value.subject
                    ? 'border-red-500'
                    : 'border-border/20 dark:border-white/10 focus:border-primary',
                ]"
                @input="editForm.clearFieldError('subject')"
              />
              <p v-if="editForm.errors.value.subject" class="text-xs text-red-500">
                {{ editForm.errors.value.subject }}
              </p>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
                Status
              </label>
              <select
                v-model="editForm.values.status"
                class="w-full px-3 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background text-sm focus:outline-none focus:border-primary"
                @change="editForm.clearFieldError('status')"
              >
                <option value="unread">Unread</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </select>
              <p v-if="editForm.errors.value.status" class="text-xs text-red-500">
                {{ editForm.errors.value.status }}
              </p>
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Message *
            </label>
            <textarea
              v-model="editForm.values.message"
              rows="4"
              class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none resize-none"
              :class="[
                editForm.errors.value.message
                  ? 'border-red-500'
                  : 'border-border/20 dark:border-white/10 focus:border-primary',
              ]"
              @input="editForm.clearFieldError('message')"
            />
            <p v-if="editForm.errors.value.message" class="text-xs text-red-500">
              {{ editForm.errors.value.message }}
            </p>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
              Internal Notes
            </label>
            <textarea
              v-model="editForm.values.notes"
              rows="2"
              placeholder="Private follow-up notes..."
              class="w-full px-3 py-2 rounded-lg border bg-background/50 text-sm focus:outline-none resize-none"
              :class="[
                editForm.errors.value.notes
                  ? 'border-red-500'
                  : 'border-border/20 dark:border-white/10 focus:border-primary',
              ]"
              @input="editForm.clearFieldError('notes')"
            />
            <p v-if="editForm.errors.value.notes" class="text-xs text-red-500">
              {{ editForm.errors.value.notes }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 p-5 border-t border-border/10 bg-secondary/10">
          <button
            type="button"
            :disabled="editForm.isSubmitting.value"
            class="px-4 py-2 bg-secondary hover:bg-secondary/85 border border-border/10 rounded-lg text-xs font-semibold cursor-pointer"
            @click="showEditModal = false"
          >
            Close
          </button>
          <button
            type="submit"
            :disabled="editForm.isSubmitting.value"
            class="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <PhSpinner v-if="editForm.isSubmitting.value" class="animate-spin" :size="14" />
            <span>{{ editForm.isSubmitting.value ? 'Saving...' : 'Save Changes' }}</span>
          </button>
        </div>
      </form>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        class="absolute inset-0 bg-black/60 backdrop-blur-sm"
        @click="!isDeleting && (showDeleteModal = false)"
      />
      <div
        class="relative bg-background border border-border/10 dark:border-white/10 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-6 z-10"
      >
        <div class="flex items-start gap-4">
          <span class="p-3 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 shrink-0">
            <PhWarning :size="24" />
          </span>
          <div class="space-y-1.5">
            <h6 class="font-bold leading-tight">Delete Contact Message?</h6>
            <p class="text-xs text-foreground/55 leading-relaxed">
              Are you sure you want to delete the message from
              <span class="font-semibold text-foreground">{{ contactToDelete?.name }}</span>? This
              cannot be undone.
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3">
          <button
            type="button"
            :disabled="isDeleting"
            class="px-4 py-2 bg-secondary hover:bg-secondary/85 border border-border/10 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
            @click="showDeleteModal = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="isDeleting"
            class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            @click="confirmDelete"
          >
            <PhSpinner v-if="isDeleting" class="animate-spin" :size="14" />
            <span>{{ isDeleting ? 'Deleting...' : 'Delete' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
