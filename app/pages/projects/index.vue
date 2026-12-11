<script lang="ts" setup>
import { PhArrowCounterClockwise, PhFolderOpen, PhSparkle, PhSpinner } from '@phosphor-icons/vue'
import type { ProjectsResponse } from '~/types/projects'
import type { SelectOptionItem } from '~/types/select'

const route = useRoute()
const router = useRouter()

const currentPage = ref(1)
const limit = 9

const searchTerm = computed(() =>
  typeof route.query.search === 'string' ? route.query.search.trim() : '',
)

const isFeaturedOnly = computed(() => route.query.featured === 'true')

const sortBy = computed(() =>
  typeof route.query.sort === 'string' && route.query.sort.trim()
    ? route.query.sort.trim()
    : '-createdAt',
)

const sortOptions: SelectOptionItem[] = [
  { label: 'Oldest First', value: 'createdAt' },
  { label: 'Title (A–Z)', value: 'title' },
]

watch([searchTerm, isFeaturedOnly, sortBy], () => {
  currentPage.value = 1
})

const { data, isLoading } = useApiQuery<ProjectsResponse>({
  key: computed(
    () =>
      `projects-page-${currentPage.value}-${searchTerm.value}-${isFeaturedOnly.value ? 'featured' : 'all'}-${sortBy.value}`,
  ),
  url: '/projects',
  queryParams: () => ({
    page: currentPage.value,
    limit,
    sort: sortBy.value,
    ...(isFeaturedOnly.value ? { featured: true } : {}),
    ...(searchTerm.value ? { searchTerm: searchTerm.value } : {}),
  }),
  watch: [currentPage, searchTerm, isFeaturedOnly, sortBy],
})

const projects = computed(() => data.value?.projects || [])
const totalCount = computed(() => data.value?.meta?.total ?? projects.value.length)
const totalPages = computed(() => data.value?.meta?.totalPages || 1)

const hasActiveFilters = computed(
  () => Boolean(searchTerm.value || isFeaturedOnly.value || sortBy.value !== '-createdAt'),
)

const setFeaturedFilter = (featured: boolean) => {
  const nextQuery: Record<string, any> = { ...route.query }
  if (featured) {
    nextQuery.featured = 'true'
  } else {
    delete nextQuery.featured
  }
  delete nextQuery.page
  void router.replace({ query: nextQuery })
}

const resetFilters = () => {
  void router.replace({ query: {} })
}

const changePage = (pageNum: number) => {
  currentPage.value = pageNum
}
</script>

<template>
  <div class="relative py-12 sm:py-16 md:py-20 overflow-hidden min-h-screen">
    <!-- Backdrop Glow Elements -->
    <div
      class="absolute top-24 left-1/4 -translate-x-1/2 w-96 h-96 bg-primary/6 rounded-full blur-[130px] pointer-events-none"
    />
    <div
      class="absolute bottom-32 right-1/4 translate-x-1/2 w-96 h-96 bg-accent/6 rounded-full blur-[130px] pointer-events-none"
    />

    <div class="cont space-y-10 sm:space-y-12 relative z-10">
      <!-- Section Heading -->
      <div class="space-y-5">
        <CommonSectionHeading :center="true">
          <template #subheading>Portfolio</template>
          <template #heading>
            <h1 class="capitalize">
              Selected <span>Projects</span>
            </h1>
          </template>
          <template #paragraph>
            <p
              class="max-w-2xl mx-auto text-foreground/70 dark:text-foreground/65 leading-relaxed text-center text-sm sm:text-base md:text-lg"
            >
              A curated collection of production web applications, B2B platforms, e-commerce marketplaces, and
              interactive interfaces engineered end to end.
            </p>
          </template>
        </CommonSectionHeading>
      </div>

      <!-- Glassmorphic Filter & Search Toolbar -->
      <div
        class="rounded-2xl border border-border/15 dark:border-white/10 bg-secondary/30 dark:bg-secondary/20 backdrop-blur-md p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5"
      >
        <!-- Left: Segmented View Filter + Result Count -->
        <div class="flex flex-wrap items-center gap-3">
          <div
            class="inline-flex items-center p-1 rounded-xl bg-background/70 dark:bg-background/50 border border-border/15 dark:border-white/8"
          >
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer"
              :class="
                !isFeaturedOnly
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-foreground/70 hover:text-foreground'
              "
              @click="setFeaturedFilter(false)"
            >
              <PhFolderOpen :size="15" />
              <span>All Projects</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer"
              :class="
                isFeaturedOnly
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-foreground/70 hover:text-foreground'
              "
              @click="setFeaturedFilter(true)"
            >
              <PhSparkle :size="15" :weight="isFeaturedOnly ? 'fill' : 'regular'" />
              <span>Featured</span>
            </button>
          </div>

          <span
            v-if="!isLoading"
            class="inline-flex items-center px-3 py-1 rounded-full bg-background/60 dark:bg-white/5 border border-border/10 dark:border-white/8 text-xs font-medium text-foreground/65"
          >
            {{ totalCount }} {{ totalCount === 1 ? 'project' : 'projects' }}
          </span>
        </div>

        <!-- Right: Search + Sort + Reset -->
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <CommonSearchField
            placeholder="Search projects, stack, role..."
            class-name="w-full sm:w-64 lg:w-72"
          />

          <CommonFilterSelect
            param-name="sort"
            :options="sortOptions"
            default-option-label="Newest First"
            placeholder="Sort by"
            class-name="w-full sm:w-44"
            trigger-class-name="h-[38px] min-h-[38px] rounded-lg bg-background/60"
          />

          <button
            v-if="hasActiveFilters"
            type="button"
            class="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border/20 dark:border-white/10 bg-background/60 text-xs font-semibold text-foreground/75 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer shrink-0"
            @click="resetFilters"
          >
            <PhArrowCounterClockwise :size="14" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center py-24 space-y-3">
        <PhSpinner class="animate-spin text-primary" :size="38" />
        <p class="text-sm text-foreground/60 font-medium">Loading projects...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="projects.length === 0" class="py-8">
        <CommonNoData
          title="No Projects Found"
          :message="
            searchTerm
              ? `No projects matched &quot;${searchTerm}&quot;. Try another search term or clear filters.`
              : isFeaturedOnly
                ? 'No featured projects matched your selection.'
                : 'There are no projects in the portfolio yet. Please check back later!'
          "
        />
      </div>

      <!-- Projects Grid & Pagination -->
      <div v-else class="space-y-12 sm:space-y-16">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8 items-stretch">
          <div v-for="project in projects" :key="project.slug" class="h-full">
            <CommonProjectCard :project="project" />
          </div>
        </div>

        <CommonPagination :current-page="currentPage" :total-pages="totalPages" @page-change="changePage" />
      </div>

      <!-- Bottom CTA -->
      <div class="pt-6 border-t border-border/10 dark:border-white/5">
        <CTA />
      </div>
    </div>
  </div>
</template>
