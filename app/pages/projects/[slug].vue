<script lang="ts" setup>
import { PhArrowLeft, PhSpinner } from '@phosphor-icons/vue'
import type { Project } from '~/types/projects'

const FsLightbox = defineAsyncComponent(async () => {
  const mod: any = await import('fslightbox-vue')
  return mod.default || mod
})

const route = useRoute()
const toggler = ref(false)

const slug = computed(() => {
  const s = route.params.slug
  return Array.isArray(s) ? s[0] : s
})

const { data: project, isLoading } = useApiQuery<Project>({
  key: computed(() => `project-detail-${slug.value}`),
  url: computed(() => `/projects/${slug.value}`),
  watch: [slug],
})

const lightboxSources = computed(() => {
  if (!project.value) return []
  const sources: string[] = []
  if (Array.isArray(project.value.images)) {
    project.value.images.forEach((img: any) => {
      if (img && typeof img === 'string' && img.trim() !== '') {
        sources.push(img)
      }
    })
  }
  if (sources.length === 0 && project.value.image && typeof project.value.image === 'string' && project.value.image.trim() !== '') {
    sources.push(project.value.image)
  }
  return sources
})
</script>

<template>
  <div class="relative py-12 sm:py-16 md:py-24 overflow-hidden min-h-screen">
    <!-- Premium Backdrop Glow Accents -->
    <div
      class="absolute top-1/4 left-1/4 -translate-x-1/2 w-96 h-96 bg-primary/5 rounded-full blur-[120px] pointer-events-none"
    />
    <div
      class="absolute bottom-1/4 right-1/4 translate-x-1/2 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none"
    />

    <!-- Main Container -->
    <div class="cont space-y-12 sm:space-y-16">
      <!-- Back Link -->
      <div class="flex">
        <NuxtLink
          to="/projects"
          class="inline-flex items-center gap-2 text-sm font-semibold text-foreground/60 hover:text-primary transition-colors group"
        >
          <PhArrowLeft :size="18" class="group-hover:-translate-x-1 transition-transform" />
          <span>Back to Portfolio</span>
        </NuxtLink>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="text-center py-24 flex flex-col items-center justify-center space-y-4">
        <PhSpinner class="animate-spin text-primary" :size="48" />
        <p class="text-foreground/50 text-sm">Loading project details...</p>
      </div>

      <!-- Project Found State -->
      <div v-else-if="project" class="space-y-12 sm:space-y-16">
        <!-- Header Showcase area -->
        <ProjectDetailsDetailHeader
          :title="project.title"
          :overview="project.overview"
          :client="project.client || 'Personal Project'"
          :role="project.role"
          :timeline="project.timeline"
        />

        <!-- Image Mockup Showcase -->
        <ProjectDetailsDetailImage
          :image="project.images?.[0] || project.image || ''"
          :title="project.title"
          :live-url="project.liveUrl"
          @open-lightbox="toggler = !toggler"
        />

        <!-- Lightbox Component -->
        <ClientOnly>
          <FsLightbox
            v-if="lightboxSources.length > 0"
            :toggler="toggler"
            :sources="lightboxSources"
          />
        </ClientOnly>

        <!-- Double Column Content block -->
        <div class="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-12 sm:gap-16">
          <ProjectDetailsDetailContent
            :challenges="project.challenges"
            :solution="project.solution"
            :features="project.features"
          />
          <ProjectDetailsDetailSidebar
            :title="project.title"
            :tags="project.tags"
            :github-frontend-url="project.githubFrontendUrl || undefined"
            :github-backend-url="project.githubBackendUrl || undefined"
            :live-url="project.liveUrl"
          />
        </div>
      </div>

      <!-- Project Not Found State -->
      <div v-else class="text-center py-16 space-y-6">
        <h4 class="capitalize">Project Not Found</h4>
        <p class="text-foreground/60 max-w-md mx-auto">
          The project detail page you are trying to view does not exist or has been relocated.
        </p>
        <NuxtLink to="/projects" class="inline-block">
          <CommonButton type="primary">
            <template #preicon>
              <PhArrowLeft :size="18" />
            </template>
            <span>Back to Portfolio</span>
          </CommonButton>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
