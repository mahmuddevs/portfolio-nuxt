<script lang="ts" setup>
import { PhArrowLeft, PhCaretRight, PhSpinner } from '@phosphor-icons/vue'
import type { LightboxImage } from '~/types/lightbox'
import type { Project } from '~/types/projects'

const route = useRoute()
const isLightboxOpen = ref(false)
const lightboxIndex = ref(0)

const slug = computed(() => {
  const s = route.params.slug
  return Array.isArray(s) ? s[0] : s
})

const { data: project, isLoading } = useApiQuery<Project>({
  key: computed(() => `project-detail-${slug.value}`),
  url: computed(() => `/projects/${slug.value}`),
  watch: [slug],
})

const projectImages = computed<string[]>(() => {
  if (!project.value) return []
  const sources: string[] = []
  if (Array.isArray(project.value.images)) {
    for (const img of project.value.images) {
      if (typeof img === 'string' && img.trim() !== '') {
        sources.push(img)
      }
    }
  }
  if (sources.length === 0 && typeof project.value.image === 'string' && project.value.image.trim() !== '') {
    sources.push(project.value.image)
  }
  return sources
})

const lightboxImages = computed<LightboxImage[]>(() =>
  projectImages.value.map((src, idx) => ({
    src,
    alt: `${project.value?.title || 'Project'} screenshot ${idx + 1}`,
    caption: `${project.value?.title || 'Project'} — Screenshot ${idx + 1} of ${projectImages.value.length}`,
  })),
)

const openLightbox = (index: number) => {
  lightboxIndex.value = index
  isLightboxOpen.value = true
}
</script>

<template>
  <div class="relative py-10 sm:py-14 md:py-20 overflow-hidden min-h-screen">
    <!-- Backdrop Glow Accents -->
    <div
      class="absolute top-24 left-1/4 -translate-x-1/2 w-96 h-96 bg-primary/6 rounded-full blur-[130px] pointer-events-none"
    />
    <div
      class="absolute bottom-24 right-1/4 translate-x-1/2 w-96 h-96 bg-accent/6 rounded-full blur-[130px] pointer-events-none"
    />

    <!-- Main Container -->
    <div class="cont space-y-10 sm:space-y-14 relative z-10">
      <!-- Top Navigation / Breadcrumb Bar -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <NuxtLink
          to="/projects"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border/15 dark:border-white/10 bg-secondary/30 dark:bg-secondary/20 text-sm font-semibold text-foreground/75 hover:text-primary hover:border-primary/40 transition-all group"
        >
          <PhArrowLeft :size="16" class="group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to Projects</span>
        </NuxtLink>

        <nav
          v-if="project"
          aria-label="Breadcrumb"
          class="hidden sm:flex items-center gap-2 text-xs font-medium text-foreground/55 font-sans"
        >
          <NuxtLink to="/" class="hover:text-primary transition-colors">Home</NuxtLink>
          <PhCaretRight :size="12" />
          <NuxtLink to="/projects" class="hover:text-primary transition-colors">Projects</NuxtLink>
          <PhCaretRight :size="12" />
          <span class="text-foreground/85 font-semibold max-w-56 truncate">{{ project.title }}</span>
        </nav>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="text-center py-24 flex flex-col items-center justify-center space-y-4">
        <PhSpinner class="animate-spin text-primary" :size="44" />
        <p class="text-foreground/55 text-sm">Loading project details...</p>
      </div>

      <!-- Project Found State -->
      <div v-else-if="project" class="space-y-12 sm:space-y-16">
        <!-- Hero Showcase Header -->
        <ProjectDetailsDetailHeader
          :title="project.title"
          :description="project.description"
          :overview="project.overview"
          :client="project.client || 'Client / Production'"
          :role="project.role"
          :timeline="project.timeline"
          :live-url="project.liveUrl"
          :featured="project.featured"
          :github-frontend-url="project.githubFrontendUrl || undefined"
          :github-backend-url="project.githubBackendUrl || undefined"
        />

        <!-- Browser-Framed Gallery Showcase -->
        <ProjectDetailsDetailImage
          :images="projectImages"
          :title="project.title"
          :live-url="project.liveUrl"
          @open-lightbox="openLightbox"
        />

        <!-- Zoomable Gallery Lightbox -->
        <CommonLightbox
          :images="lightboxImages"
          :initial-index="lightboxIndex"
          :open="isLightboxOpen"
          @close="isLightboxOpen = false"
        />

        <!-- Narrative & Sticky Sidebar -->
        <div class="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-8 lg:gap-12 items-start">
          <ProjectDetailsDetailContent
            :overview="project.overview"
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

        <!-- Bottom CTA -->
        <div class="pt-4 border-t border-border/10 dark:border-white/5">
          <CTA />
        </div>
      </div>

      <!-- Project Not Found State -->
      <div v-else class="text-center py-20 space-y-6">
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
