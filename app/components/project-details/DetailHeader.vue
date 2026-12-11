<script lang="ts" setup>
import {
  PhArrowUpRight,
  PhCalendar,
  PhCpu,
  PhGithubLogo,
  PhGlobe,
  PhSparkle,
  PhUser,
} from '@phosphor-icons/vue'

const props = defineProps<{
  title: string
  description?: string
  overview?: string
  client: string
  role?: string
  timeline?: string
  liveUrl: string
  featured?: boolean
  githubFrontendUrl?: string
  githubBackendUrl?: string
}>()

const titleParts = computed(() => {
  const separators = [' — ', ' - ', ': ']
  for (const sep of separators) {
    const idx = props.title.indexOf(sep)
    if (idx > 0) {
      return {
        lead: props.title.slice(0, idx),
        accent: props.title.slice(idx + sep.length),
      }
    }
  }
  return { lead: props.title, accent: '' }
})

const liveHost = computed(() => {
  try {
    return new URL(props.liveUrl).hostname.replace(/^www\./, '')
  } catch {
    return props.liveUrl
  }
})

const leadText = computed(() => props.description?.trim() || '')
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-10 items-start">
    <!-- Left: Title, Lead Summary, Primary Actions -->
    <div class="space-y-5">
      <div class="flex flex-wrap items-center gap-2.5">
        <span
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-primary/10 text-primary border border-primary/20"
        >
          Project Case Study
        </span>
        <span
          v-if="featured"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary/60 dark:bg-white/5 text-foreground/80 border border-border/15 dark:border-white/10"
        >
          <PhSparkle :size="13" weight="fill" class="text-primary" />
          Featured
        </span>
      </div>

      <h1 class="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground leading-[1.12]">
        {{ titleParts.lead }}
        <span v-if="titleParts.accent" class="text-primary"> — {{ titleParts.accent }}</span>
      </h1>

      <p v-if="leadText" class="text-base sm:text-lg text-foreground/75 dark:text-foreground/70 leading-relaxed max-w-2xl">
        {{ leadText }}
      </p>
      <CommonSunEditorContent
        v-else-if="overview"
        :content="overview"
        class="text-foreground/75 max-w-2xl"
      />

      <!-- Primary Quick Actions -->
      <div class="flex flex-wrap items-center gap-3 pt-2">
        <CommonExternalLink v-if="liveUrl" :href="liveUrl" :aria-label="`Visit live site for ${title}`">
          <CommonButton type="primary" class="py-2.5! px-5! text-sm">
            <span>Launch Live Site</span>
            <template #posticon>
              <PhArrowUpRight :size="16" />
            </template>
          </CommonButton>
        </CommonExternalLink>

        <CommonExternalLink
          v-if="githubFrontendUrl"
          :href="githubFrontendUrl"
          :aria-label="`View GitHub repository for ${title}`"
        >
          <CommonButton type="secondary" class="py-2.5! px-4! text-sm">
            <template #preicon>
              <PhGithubLogo :size="16" />
            </template>
            <span>{{ githubBackendUrl ? 'Frontend Repo' : 'Source Code' }}</span>
          </CommonButton>
        </CommonExternalLink>

        <CommonExternalLink
          v-if="githubBackendUrl"
          :href="githubBackendUrl"
          :aria-label="`View Backend GitHub repository for ${title}`"
        >
          <CommonButton type="secondary" class="py-2.5! px-4! text-sm">
            <template #preicon>
              <PhGithubLogo :size="16" />
            </template>
            <span>{{ githubFrontendUrl ? 'Backend Repo' : 'Source Code' }}</span>
          </CommonButton>
        </CommonExternalLink>
      </div>
    </div>

    <!-- Right: Quick Metadata Panel -->
    <div
      class="bg-secondary/35 dark:bg-secondary/20 border border-border/15 dark:border-white/8 rounded-2xl p-6 divide-y divide-border/10 dark:divide-white/5 shadow-sm backdrop-blur-md font-sans"
    >
      <div class="flex items-center gap-3.5 pb-4 text-sm text-foreground/85">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15">
          <PhUser :size="18" />
        </div>
        <div class="min-w-0">
          <span class="block text-[11px] text-foreground/45 font-semibold uppercase tracking-wider">Client / Scope</span>
          <span class="font-semibold text-foreground">{{ client }}</span>
        </div>
      </div>

      <div v-if="role" class="flex items-center gap-3.5 py-4 text-sm text-foreground/85">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15">
          <PhCpu :size="18" />
        </div>
        <div class="min-w-0">
          <span class="block text-[11px] text-foreground/45 font-semibold uppercase tracking-wider">Role</span>
          <span class="font-semibold text-foreground">{{ role }}</span>
        </div>
      </div>

      <div v-if="timeline" class="flex items-center gap-3.5 py-4 text-sm text-foreground/85">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15">
          <PhCalendar :size="18" />
        </div>
        <div class="min-w-0">
          <span class="block text-[11px] text-foreground/45 font-semibold uppercase tracking-wider">Timeline</span>
          <span class="font-semibold text-foreground">{{ timeline }}</span>
        </div>
      </div>

      <div v-if="liveUrl" class="flex items-center gap-3.5 pt-4 text-sm text-foreground/85">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15">
          <PhGlobe :size="18" />
        </div>
        <div class="min-w-0 flex-1">
          <span class="block text-[11px] text-foreground/45 font-semibold uppercase tracking-wider">Deployment</span>
          <CommonExternalLink
            :href="liveUrl"
            class="inline-flex items-center gap-1 font-semibold text-primary hover:underline truncate max-w-full"
          >
            <span class="truncate">{{ liveHost }}</span>
            <PhArrowUpRight :size="14" class="shrink-0" />
          </CommonExternalLink>
        </div>
      </div>
    </div>
  </div>
</template>
