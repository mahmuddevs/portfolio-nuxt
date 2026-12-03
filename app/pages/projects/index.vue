<script lang="ts" setup>
import { PhSpinner } from '@phosphor-icons/vue'
import type { ProjectsResponse } from '~/types/projects'

const route = useRoute()
const currentPage = ref(1)
const limit = 6
const searchTerm = computed(() =>
  typeof route.query.search === 'string' ? route.query.search.trim() : '',
)

watch(searchTerm, () => {
  currentPage.value = 1
})

const { data, isLoading } = useApiQuery<ProjectsResponse>({
  key: computed(() => `projects-page-${currentPage.value}-${searchTerm.value}`),
  url: '/projects',
  queryParams: () => ({
    page: currentPage.value,
    limit,
    sort: '-createdAt',
    ...(searchTerm.value ? { searchTerm: searchTerm.value } : {}),
  }),
  watch: [currentPage, searchTerm],
})

const projects = computed(() => data.value?.projects || [])
const totalPages = computed(() => data.value?.meta?.totalPages || 1)

const changePage = (pageNum: number) => {
  currentPage.value = pageNum
}
</script>

<template>
  <div class="relative py-12 sm:py-16 md:py-24 overflow-hidden">
    <!-- Premium Backdrop Glow Elements -->
    <div
      class="absolute top-1/4 left-1/4 -translate-x-1/2 w-96 h-96 bg-primary/5 rounded-full blur-[120px] pointer-events-none"
    />
    <div
      class="absolute bottom-1/4 right-1/4 translate-x-1/2 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none"
    />

    <div class="cont space-y-12 sm:space-y-16">
      <!-- Section Heading -->
      <CommonSectionHeading :center="true">
        <template #subheading>Portfolio</template>
        <template #heading>
          <h2 class="capitalize">
            All My <span>Projects</span>
          </h2>
        </template>
        <template #paragraph>
          <p
            class="max-w-2xl mx-auto text-foreground/70 dark:text-foreground/60 leading-relaxed text-center text-sm sm:text-base md:text-lg"
          >
            Discover a showcase of modern web architectures, customized developer tools, analytics consoles, and
            interactive experiences crafted with precision.
          </p>
        </template>
      </CommonSectionHeading>

      <!-- Search Bar (Right-aligned) -->
      <div class="flex justify-end">
        <CommonSearchField placeholder="Search projects, technologies..." />
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center py-20 space-y-3">
        <PhSpinner class="animate-spin text-primary" :size="36" />
        <p class="text-sm text-foreground/60 font-medium">Loading projects...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="projects.length === 0" class="py-6">
        <CommonNoData
          title="No Projects Found"
          :message="
            searchTerm
              ? `No projects matched &quot;${searchTerm}&quot;. Try another search term.`
              : 'There are no projects in the portfolio yet. Please check back later!'
          "
        />
      </div>

      <div v-else class="space-y-12 sm:space-y-16">
        <!-- Projects Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div v-for="project in projects" :key="project.slug" class="h-full">
            <CommonProjectCard :project="project" />
          </div>
        </div>

        <!-- Reusable Premium Pagination Controls -->
        <CommonPagination :current-page="currentPage" :total-pages="totalPages" @page-change="changePage" />
      </div>
    </div>
  </div>
</template>
