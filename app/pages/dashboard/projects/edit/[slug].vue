<script lang="ts" setup>
import { PhArrowLeft } from '@phosphor-icons/vue'
import type { Project } from '~/types/projects'

definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
})

const route = useRoute()
const projectSlug = computed(() => {
  const s = route.params.slug
  return Array.isArray(s) ? s[0] : (s as string)
})

const {
  data: project,
  isLoading: isFetching,
  error: fetchError,
} = useApiQuery<Project>({
  key: computed(() => `edit-project-${projectSlug.value}`),
  url: computed(() => `/projects/${projectSlug.value}`),
  isPrivate: true,
  queryParams: { includeDrafts: 'true' },
  watch: [projectSlug],
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <NuxtLink
        to="/dashboard/projects"
        class="p-2 bg-secondary hover:bg-secondary/80 border border-border/10 rounded-lg text-foreground transition-colors inline-flex items-center justify-center cursor-pointer"
        aria-label="Back to projects"
      >
        <PhArrowLeft :size="18" />
      </NuxtLink>
      <div>
        <h4>Edit Project</h4>
        <p class="text-sm text-foreground/55">
          Update {{ project?.title || 'project details' }}, save as draft, or publish live.
        </p>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="isFetching" class="space-y-4">
      <div class="h-16 rounded-2xl bg-secondary/30 dark:bg-white/5 animate-pulse" />
      <div class="h-96 rounded-2xl bg-secondary/30 dark:bg-white/5 animate-pulse" />
    </div>

    <!-- Error / Not Found -->
    <div
      v-else-if="fetchError || !project"
      class="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm"
    >
      Project not found or failed to load.
    </div>

    <!-- Multi-Step Edit Wizard -->
    <DashboardProjectWizard v-else mode="edit" :initial-project="project" />
  </div>
</template>
