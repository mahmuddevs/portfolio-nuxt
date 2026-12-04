<script lang="ts" setup>
import { PhArrowLeft } from '@phosphor-icons/vue'

definePageMeta({
  layout: 'dashboard',
  middleware: ['admin-auth'],
  pageTransition: { name: 'fade-slide', mode: 'out-in' },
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
        <h4>Add New Project</h4>
        <p class="text-sm text-foreground/55">
          Follow the steps below to publish a project or save it as a draft.
        </p>
      </div>
    </div>

    <DashboardProjectWizard mode="create" />
  </div>
</template>
