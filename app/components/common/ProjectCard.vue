<script setup lang="ts">
import {
  PhArrowRight,
  PhArrowUpRight,
  PhEye,
  PhImages,
  PhSparkle,
} from '@phosphor-icons/vue'
import type { Project } from '~/types/projects'

const props = defineProps<{
  project: Project
}>()

const coverImage = computed(() => props.project.image || props.project.images?.[0] || '')
const imageCount = computed(() => props.project.images?.length || (coverImage.value ? 1 : 0))
const visibleTags = computed(() => props.project.tags?.slice(0, 4) || [])
const extraTagCount = computed(() => Math.max(0, (props.project.tags?.length || 0) - 4))
const metaLine = computed(() => [props.project.role, props.project.timeline].filter(Boolean).join(' · '))
</script>

<template>
  <article
    class="group relative flex flex-col h-full bg-secondary/25 dark:bg-secondary/20 border border-border/15 dark:border-white/8 rounded-2xl overflow-hidden shadow-xs hover:border-primary/35 hover:shadow-2xl hover:shadow-primary/5 dark:hover:shadow-primary/10 transition-all duration-500 ease-out hover:-translate-y-1.5"
  >
    <!-- Project Image Container -->
    <NuxtLink
      :to="'/projects/' + project.slug"
      class="block relative overflow-hidden aspect-video w-full bg-secondary/50 dark:bg-secondary/40 border-b border-border/10 dark:border-white/5"
    >
      <img
        v-if="coverImage"
        :src="coverImage"
        :alt="project.title"
        class="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-700 ease-out"
        loading="lazy"
      />

      <!-- Top Overlay Badges -->
      <div class="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
        <span
          v-if="project.featured"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background/85 dark:bg-black/65 backdrop-blur-md border border-border/15 dark:border-white/15 text-[11px] font-semibold text-foreground shadow-xs"
        >
          <PhSparkle :size="12" weight="fill" class="text-primary" />
          Featured
        </span>
        <span v-else />

        <span
          v-if="imageCount > 1"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background/85 dark:bg-black/65 backdrop-blur-md border border-border/15 dark:border-white/15 text-[11px] font-semibold text-foreground/85 shadow-xs"
        >
          <PhImages :size="12" class="text-primary" />
          {{ imageCount }}
        </span>
      </div>

      <!-- Hover Overlay with Case Study Prompt -->
      <div
        class="absolute inset-0 bg-linear-to-t from-background/95 via-background/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 ease-out flex items-end justify-between p-4 sm:p-5"
      >
        <span
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-white text-xs font-semibold shadow-md translate-y-2 group-hover:translate-y-0 transition-transform duration-300"
        >
          <span>Explore Case Study</span>
          <PhArrowRight :size="13" />
        </span>
      </div>
    </NuxtLink>

    <!-- Project Details -->
    <div class="flex-1 flex flex-col p-5 sm:p-6 @container">
      <p v-if="metaLine" class="text-xs font-semibold text-primary/90 mb-1.5 truncate">
        {{ metaLine }}
      </p>

      <h4 class="text-lg sm:text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors duration-300">
        <NuxtLink :to="'/projects/' + project.slug" class="hover:text-primary transition-colors duration-300">
          {{ project.title }}
        </NuxtLink>
      </h4>

      <p class="mt-2.5 text-sm text-foreground/70 dark:text-foreground/65 flex-1 leading-relaxed line-clamp-3">
        {{ project.description }}
      </p>

      <!-- Tags List -->
      <div class="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-border/10 dark:border-white/5">
        <span
          v-for="tag in visibleTags"
          :key="tag"
          class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-background/80 dark:bg-background/50 border border-border/20 dark:border-white/8 text-foreground/80 dark:text-foreground/75"
        >
          {{ tag }}
        </span>
        <span
          v-if="extraTagCount > 0"
          class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-primary/10 border border-primary/20 text-primary"
        >
          +{{ extraTagCount }}
        </span>
      </div>

      <!-- Action Buttons -->
      <div
        class="flex flex-col @xs:flex-row items-center gap-2.5 mt-5 pt-4 border-t border-border/10 dark:border-white/5"
      >
        <NuxtLink
          :to="'/projects/' + project.slug"
          class="w-full flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border/20 dark:border-white/10 bg-background/60 dark:bg-white/3 text-sm font-semibold hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-all duration-300"
        >
          <PhEye :size="17" />
          <span>View Details</span>
        </NuxtLink>
        <CommonExternalLink
          :href="project.liveUrl"
          :aria-label="`View Live Demo for ${project.title}`"
          class="w-full flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25 transition-all duration-300"
        >
          <span>Live Demo</span>
          <PhArrowUpRight :size="16" />
        </CommonExternalLink>
      </div>
    </div>
  </article>
</template>
