<script lang="ts" setup>
import {
  PhCheck,
  PhCode,
  PhDotsThreeVertical,
  PhPencil,
  PhPlus,
  PhSpinner,
  PhTrash,
  PhWarning,
  PhX,
} from '@phosphor-icons/vue'
import { toast } from 'vue-sonner'
import type { SkillItem, SkillLevel, SkillsResponse } from '~/types/skills'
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

const VALID_LEVELS: SkillLevel[] = ['exploring', 'intermediate', 'advance']
const levelFilter = computed<'' | SkillLevel>(() => {
  const raw = typeof route.query.level === 'string' ? route.query.level.trim() : ''
  return VALID_LEVELS.includes(raw as SkillLevel) ? (raw as SkillLevel) : ''
})

const levelOptions: { value: SkillLevel; label: string }[] = [
  { value: 'exploring', label: 'Exploring' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advance', label: 'Advance' },
]

const levelStyles: Record<SkillLevel, string> = {
  exploring: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
  intermediate: 'bg-sky-500/10 text-sky-500 border-sky-500/25',
  advance: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
}

const levelLabels: Record<SkillLevel, string> = {
  exploring: 'Exploring',
  intermediate: 'Intermediate',
  advance: 'Advance',
}

watch([searchTerm, levelFilter], () => {
  currentPage.value = 1
})

const {
  data: responseData,
  isLoading,
  refetch,
} = useApiQuery<SkillsResponse>({
  key: computed(
    () => `dashboard-skills-${currentPage.value}-${levelFilter.value || 'all'}-${searchTerm.value}`,
  ),
  url: '/skills',
  isPrivate: true,
  queryParams: () => ({
    page: currentPage.value,
    limit,
    sort: '-createdAt',
    ...(searchTerm.value ? { searchTerm: searchTerm.value } : {}),
    ...(levelFilter.value ? { level: levelFilter.value } : {}),
  }),
  watch: [currentPage, levelFilter, searchTerm],
})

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

// Create / Edit Modal
const showFormModal = ref(false)
const editingSkill = ref<SkillItem | null>(null)
const formName = ref('')
const formLevel = ref<SkillLevel>('exploring')
const logoFiles = ref<File[]>([])
const existingLogoUrls = ref<string[]>([])
const formError = ref('')
const formFieldErrors = ref<Record<string, string>>({})
const isSubmitting = ref(false)

const isEditing = computed(() => Boolean(editingSkill.value))

const openCreateModal = () => {
  editingSkill.value = null
  formName.value = ''
  formLevel.value = 'exploring'
  logoFiles.value = []
  existingLogoUrls.value = []
  formError.value = ''
  formFieldErrors.value = {}
  showFormModal.value = true
}

const openEditModal = (skill: SkillItem) => {
  editingSkill.value = skill
  formName.value = skill.name
  formLevel.value = skill.level
  logoFiles.value = []
  existingLogoUrls.value = skill.logoUrl ? [skill.logoUrl] : []
  formError.value = ''
  formFieldErrors.value = {}
  showFormModal.value = true
}

const closeFormModal = () => {
  if (isSubmitting.value) return
  showFormModal.value = false
  editingSkill.value = null
}

watch(logoFiles, (next) => {
  if (next.length > 0 && formFieldErrors.value.logo) {
    delete formFieldErrors.value.logo
  }
})

const handleSubmit = async () => {
  formError.value = ''
  formFieldErrors.value = {}

  const trimmedName = formName.value.trim()
  if (!trimmedName) {
    formFieldErrors.value.name = 'Skill name is required.'
  }
  if (!VALID_LEVELS.includes(formLevel.value)) {
    formFieldErrors.value.level = 'Please select a proficiency level.'
  }
  if (!logoFiles.value[0] && existingLogoUrls.value.length === 0) {
    formFieldErrors.value.logo = 'Tech logo image is required.'
  }

  if (Object.keys(formFieldErrors.value).length > 0) {
    formError.value = Object.values(formFieldErrors.value)[0] || 'Please fix form errors.'
    return
  }

  isSubmitting.value = true
  try {
    const formData = new FormData()
    formData.append('name', trimmedName)
    formData.append('level', formLevel.value)
    if (logoFiles.value[0]) {
      formData.append('logo', logoFiles.value[0])
    }

    if (editingSkill.value) {
      await apiFetch(`/skills/${editingSkill.value._id}`, {
        method: 'PATCH',
        private: true,
        body: formData,
      })
      toast.success('Skill updated successfully.')
    } else {
      await apiFetch('/skills', {
        method: 'POST',
        private: true,
        body: formData,
      })
      toast.success('Skill added successfully.')
    }

    isSubmitting.value = false
    closeFormModal()
    await refetch()
  } catch (err: any) {
    if (err?.errors) formFieldErrors.value = err.errors
    formError.value = err?.message || 'Failed to save skill.'
    toast.error(formError.value)
  } finally {
    isSubmitting.value = false
  }
}

// Delete Confirmation Modal
const showDeleteModal = ref(false)
const skillToDelete = ref<SkillItem | null>(null)
const isDeleting = ref(false)

const openDeleteModal = (skill: SkillItem) => {
  skillToDelete.value = skill
  showDeleteModal.value = true
}

const closeDeleteModal = () => {
  if (isDeleting.value) return
  showDeleteModal.value = false
  skillToDelete.value = null
}

const confirmDelete = async () => {
  if (!skillToDelete.value) return
  isDeleting.value = true
  try {
    await apiFetch(`/skills/${skillToDelete.value._id}`, {
      method: 'DELETE',
      private: true,
    })
    toast.success('Skill deleted.')
    isDeleting.value = false
    closeDeleteModal()
    await refetch()
  } catch (err: any) {
    toast.error(err?.message || 'Failed to delete skill.')
  } finally {
    isDeleting.value = false
  }
}

// Quick 3-dot level menu
const updatingId = ref<string | null>(null)
const levelMenuSkill = ref<SkillItem | null>(null)
const levelMenuAnchor = ref<{ top: number; left: number; width: number } | null>(null)
const levelMenuRef = ref<HTMLElement | null>(null)

const levelMenuStyle = computed(() => {
  if (!levelMenuAnchor.value) return {}
  return {
    top: `${levelMenuAnchor.value.top + 6}px`,
    left: `${Math.max(12, levelMenuAnchor.value.left + levelMenuAnchor.value.width - 176)}px`,
  }
})

const closeLevelMenu = () => {
  levelMenuSkill.value = null
  levelMenuAnchor.value = null
}

const toggleLevelMenu = (event: MouseEvent, skill: SkillItem) => {
  if (levelMenuSkill.value?._id === skill._id) {
    closeLevelMenu()
    return
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  levelMenuAnchor.value = { top: rect.bottom, left: rect.left, width: rect.width }
  levelMenuSkill.value = skill
}

const handleGlobalPointerDown = (event: MouseEvent) => {
  if (!levelMenuSkill.value) return
  const target = event.target as HTMLElement | null
  if (target?.closest('[data-level-menu-trigger]')) return
  if (levelMenuRef.value && !levelMenuRef.value.contains(target)) {
    closeLevelMenu()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleGlobalPointerDown)
  window.addEventListener('scroll', closeLevelMenu, true)
  window.addEventListener('resize', closeLevelMenu)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleGlobalPointerDown)
  window.removeEventListener('scroll', closeLevelMenu, true)
  window.removeEventListener('resize', closeLevelMenu)
})

const updateQuickLevel = async (skill: SkillItem, nextLevel: SkillLevel) => {
  closeLevelMenu()
  if (skill.level === nextLevel) return
  updatingId.value = skill._id
  try {
    await apiFetch(`/skills/${skill._id}`, {
      method: 'PATCH',
      private: true,
      body: { level: nextLevel },
    })
    toast.success(`Updated level to ${levelLabels[nextLevel]}.`)
    await refetch()
  } catch (err: any) {
    toast.error(err?.message || 'Failed to update level.')
  } finally {
    updatingId.value = null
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
        <h4>Skills</h4>
        <p class="text-sm text-foreground/55">
          Manage your technical skills, logos, and proficiency levels.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 hover:shadow-md transition-all cursor-pointer"
        @click="openCreateModal"
      >
        <PhPlus :size="18" />
        <span>Add Skill</span>
      </button>
    </div>

    <!-- Filters Bar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
      <CommonSearchField placeholder="Search skill name..." />

      <CommonFilterSelect
        param-name="level"
        prefix="Level:"
        default-option-label="All"
        :options="levelOptions"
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
          <div class="size-10 rounded-lg bg-secondary/30 dark:bg-white/5 animate-pulse" />
          <div class="flex-1 space-y-2">
            <div class="h-4 bg-secondary/30 dark:bg-white/5 rounded w-1/4 animate-pulse" />
          </div>
          <div class="w-24 h-6 bg-secondary/30 dark:bg-white/5 rounded-full animate-pulse" />
        </div>
      </div>

      <div
        v-else-if="!responseData?.skills || responseData.skills.length === 0"
        class="flex flex-col items-center justify-center py-16 text-center space-y-3"
      >
        <div class="p-4 rounded-full bg-secondary/40 text-foreground/50 border border-border/10">
          <PhCode :size="36" />
        </div>
        <div class="max-w-md">
          <h6>No Skills Found</h6>
          <p class="text-xs text-foreground/50 mt-1">
            Add your technical stack with tech logos and levels (Exploring, Intermediate, Advance).
          </p>
        </div>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-150">
          <thead>
            <tr
              class="border-b border-border/10 text-foreground/50 text-[11px] font-semibold uppercase tracking-wider"
            >
              <th class="pb-3 pl-1">Skill</th>
              <th class="pb-3 text-center">Level</th>
              <th class="pb-3">Updated</th>
              <th class="pb-3 pr-1 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border/10 text-sm">
            <tr
              v-for="skill in responseData.skills"
              :key="skill._id"
              class="hover:bg-secondary/20 transition-colors"
            >
              <td class="py-3.5 pl-1 pr-4">
                <div class="flex items-center gap-3.5">
                  <div
                    class="size-10 rounded-xl border border-border/15 dark:border-white/10 bg-secondary/30 dark:bg-white/3 flex items-center justify-center overflow-hidden p-1.5 shrink-0"
                  >
                    <img
                      :src="skill.logoUrl"
                      :alt="skill.name"
                      class="h-full w-full object-contain"
                    />
                  </div>
                  <p class="font-semibold text-foreground">{{ skill.name }}</p>
                </div>
              </td>

              <td class="py-3.5 text-center whitespace-nowrap">
                <span
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wider"
                  :class="levelStyles[skill.level]"
                >
                  {{ levelLabels[skill.level] }}
                </span>
              </td>

              <td class="py-3.5 text-xs text-foreground/60 whitespace-nowrap">
                {{ formatDate(skill.updatedAt || skill.createdAt) }}
              </td>

              <td class="py-3.5 pr-1 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <button
                    type="button"
                    class="p-2 rounded-lg text-foreground/60 hover:text-primary hover:bg-primary/10 border border-transparent hover:border-primary/20 transition-all cursor-pointer"
                    title="Edit Skill"
                    @click="openEditModal(skill)"
                  >
                    <PhPencil :size="16" />
                  </button>
                  <button
                    type="button"
                    class="p-2 rounded-lg text-foreground/60 hover:text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/25 transition-all cursor-pointer"
                    title="Delete Skill"
                    @click="openDeleteModal(skill)"
                  >
                    <PhTrash :size="16" />
                  </button>
                  <button
                    type="button"
                    data-level-menu-trigger
                    :disabled="updatingId === skill._id"
                    class="p-2 rounded-lg text-foreground/60 hover:text-foreground hover:bg-secondary border border-transparent hover:border-border/10 transition-all cursor-pointer disabled:opacity-50"
                    title="Change Level"
                    @click="toggleLevelMenu($event, skill)"
                  >
                    <PhSpinner
                      v-if="updatingId === skill._id"
                      :size="16"
                      class="animate-spin text-primary"
                    />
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

    <!-- Portalled 3-Dot Level Menu -->
    <Teleport to="body">
      <div
        v-if="levelMenuSkill && levelMenuAnchor"
        ref="levelMenuRef"
        :style="levelMenuStyle"
        class="fixed z-110 w-44 rounded-xl bg-background border border-border/20 dark:border-white/10 shadow-2xl p-1.5 space-y-0.5"
      >
        <p class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground/45">
          Change Level
        </p>
        <button
          v-for="opt in levelOptions"
          :key="opt.value"
          type="button"
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          :class="[
            levelMenuSkill.level === opt.value
              ? 'bg-primary/10 text-primary font-semibold'
              : 'text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 hover:text-foreground',
          ]"
          @click="updateQuickLevel(levelMenuSkill, opt.value)"
        >
          <span>{{ opt.label }}</span>
          <PhCheck v-if="levelMenuSkill.level === opt.value" :size="13" class="text-primary" />
        </button>
      </div>
    </Teleport>

    <!-- Add / Edit Skill Modal -->
    <CommonModal
      :is-open="showFormModal"
      size="md"
      :title="isEditing ? 'Edit Skill' : 'Add Skill'"
      :description="isEditing ? 'Update skill name, tech logo, or proficiency level.' : 'Add a new technical skill to your collection.'"
      :close-on-backdrop-click="!isSubmitting"
      :close-on-escape="!isSubmitting"
      :show-close-button="!isSubmitting"
      @close="closeFormModal"
    >
      <template #icon>
        <PhCode :size="18" class="text-primary" />
      </template>

      <form id="skill-crud-form" novalidate class="space-y-4" @submit.prevent="handleSubmit">
        <div
          v-if="formError"
          class="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center justify-between gap-2"
        >
          <span>{{ formError }}</span>
          <button type="button" @click="formError = ''">
            <PhX :size="14" />
          </button>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Skill Name <span class="text-red-500">*</span>
          </label>
          <input
            v-model="formName"
            type="text"
            maxlength="80"
            placeholder="E.g., TypeScript, Nuxt 4, MongoDB"
            class="w-full px-3 py-2.5 rounded-lg border bg-background/50 focus:outline-none focus:ring-1 text-sm"
            :class="[
              formFieldErrors.name
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                : 'border-border/20 dark:border-white/10 focus:border-primary focus:ring-primary/30',
            ]"
            @input="delete formFieldErrors.name"
          />
          <p v-if="formFieldErrors.name" class="text-xs text-red-500">
            {{ formFieldErrors.name }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-foreground/75 uppercase tracking-wider">
            Level <span class="text-red-500">*</span>
          </label>
          <CommonSelect
            v-model="formLevel"
            :options="levelOptions"
            placeholder="Select proficiency level"
            :error="formFieldErrors.level"
            :disabled="isSubmitting"
            @change="delete formFieldErrors.level"
          />
        </div>

        <CommonImageUpload
          id="skill-logo-upload"
          v-model:files="logoFiles"
          v-model:existing-urls="existingLogoUrls"
          label="Tech Logo"
          required
          :multiple="false"
          :max-files="1"
          :max-size-mb="5"
          :disabled="isSubmitting"
          :error="formFieldErrors.logo"
          columns-class="grid-cols-1"
        />
      </form>

      <template #footer>
        <button
          type="button"
          :disabled="isSubmitting"
          class="px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 text-xs sm:text-sm font-medium text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
          @click="closeFormModal"
        >
          Cancel
        </button>
        <button
          type="submit"
          form="skill-crud-form"
          :disabled="isSubmitting"
          class="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
        >
          <PhSpinner v-if="isSubmitting" :size="15" class="animate-spin" />
          <span>{{ isSubmitting ? 'Saving...' : isEditing ? 'Update Skill' : 'Create Skill' }}</span>
        </button>
      </template>
    </CommonModal>

    <!-- Delete Confirmation Modal -->
    <CommonModal
      :is-open="showDeleteModal"
      size="sm"
      title="Delete Skill?"
      :close-on-backdrop-click="!isDeleting"
      :close-on-escape="!isDeleting"
      :show-close-button="!isDeleting"
      @close="closeDeleteModal"
    >
      <template #icon>
        <PhWarning :size="18" class="text-red-500" />
      </template>

      <p class="text-xs sm:text-sm text-foreground/70">
        Remove <span class="font-semibold text-foreground">{{ skillToDelete?.name }}</span> from your skills list? This cannot be undone.
      </p>

      <template #footer>
        <button
          type="button"
          :disabled="isDeleting"
          class="px-4 py-2 rounded-lg border border-border/20 dark:border-white/10 text-xs font-medium text-foreground/80 hover:bg-secondary/70 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
          @click="closeDeleteModal"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="isDeleting"
          class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          @click="confirmDelete"
        >
          <PhSpinner v-if="isDeleting" :size="14" class="animate-spin" />
          <span>{{ isDeleting ? 'Deleting...' : 'Delete' }}</span>
        </button>
      </template>
    </CommonModal>
  </div>
</template>
