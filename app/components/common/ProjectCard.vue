<script setup lang="ts">
import { PhEye, PhArrowUpRight } from '@phosphor-icons/vue'
import type { Project } from '~/types/projects'

defineProps<{
  project: Project
}>()
</script>

<template>
  <article
    class="group relative flex flex-col h-full bg-secondary/30 dark:bg-secondary/20 border border-border/10 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-primary/5 dark:hover:shadow-primary/10 transition-all duration-500 ease-out hover:-translate-y-2"
  >
    <!-- Project Image Container -->
    <NuxtLink
      :to="'/projects/' + project.slug"
      class="block relative overflow-hidden aspect-video w-full bg-secondary/50 dark:bg-secondary/40"
    >
      <img
        :src="project.image || (project.images && project.images[0])"
        :alt="project.title"
        class="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-700 ease-out"
        loading="lazy"
      />

      <!-- Premium Dark Hover Overlay with Quick Actions -->
      <div
        class="absolute inset-0 bg-linear-to-t from-background/95 via-background/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out flex items-end justify-between p-6"
      />
    </NuxtLink>

    <!-- Project Details -->
    <div class="flex-1 flex flex-col p-6 @container">
      <h4 class="text-foreground group-hover:text-primary transition-colors duration-300">
        <NuxtLink :to="'/projects/' + project.slug" class="hover:text-primary transition-colors duration-300">
          {{ project.title }}
        </NuxtLink>
      </h4>

      <p class="mt-3 text-sm sm:text-base text-foreground/70 dark:text-foreground/60 flex-1 leading-relaxed">
        {{ project.description }}
      </p>

      <!-- Tags List -->
      <div class="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border/10 dark:border-white/5">
        <span
          v-for="tag in project.tags"
          :key="tag"
          class="px-2.5 py-1 text-xs font-semibold rounded-md bg-background border border-border/20 dark:border-white/5 text-foreground/80 dark:text-foreground/75 hover:border-primary/50 dark:hover:border-primary/50 transition-colors duration-300"
        >
          {{ tag }}
        </span>
      </div>

      <!-- Action Buttons -->
      <div
        class="flex flex-col @xs:flex-row items-center gap-3 mt-6 pt-4 border-t border-border/10 dark:border-white/5"
      >
        <NuxtLink
          :to="'/projects/' + project.slug"
          class="w-full flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-border/20 dark:border-white/10 text-sm font-semibold hover:bg-secondary dark:hover:bg-white/5 hover:text-primary dark:hover:text-primary transition-all duration-300 ease-in-out"
        >
          <PhEye :size="18" />
          <span>View Details</span>
        </NuxtLink>
        <CommonExternalLink
          :href="project.liveUrl"
          :aria-label="`View Live Demo for ${project.title}`"
          class="w-full flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30 transition-all duration-300 ease-in-out"
        >
          <span>Live Demo</span>
          <PhArrowUpRight :size="16" />
        </CommonExternalLink>
      </div>
    </div>
  </article>
</template>
