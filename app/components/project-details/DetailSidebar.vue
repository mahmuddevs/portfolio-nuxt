<script lang="ts" setup>
import {
  PhArrowRight,
  PhArrowUpRight,
  PhGithubLogo,
  PhLink,
  PhStack,
} from '@phosphor-icons/vue'

defineProps<{
  title: string
  tags: string[]
  githubFrontendUrl?: string
  githubBackendUrl?: string
  liveUrl: string
}>()
</script>

<template>
  <aside class="space-y-6 lg:sticky lg:top-24">
    <!-- Technologies Showcase -->
    <div
      class="rounded-2xl border border-border/15 dark:border-white/8 bg-secondary/25 dark:bg-secondary/15 p-6 space-y-4 backdrop-blur-xs"
    >
      <div class="flex items-center gap-2.5 border-b border-border/10 dark:border-white/8 pb-3.5">
        <PhStack :size="19" class="text-primary" />
        <h5 class="text-base font-semibold text-foreground">Technologies Used</h5>
      </div>

      <div class="flex flex-wrap gap-2 font-sans">
        <span
          v-for="tag in tags"
          :key="tag"
          class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-background/80 dark:bg-background/50 border border-border/20 dark:border-white/8 text-foreground/85 hover:border-primary/50 transition-colors"
        >
          {{ tag }}
        </span>
      </div>
    </div>

    <!-- Project Links Panel -->
    <div
      class="rounded-2xl border border-border/15 dark:border-white/8 bg-secondary/25 dark:bg-secondary/15 p-6 space-y-4 backdrop-blur-xs"
    >
      <div class="flex items-center gap-2.5 border-b border-border/10 dark:border-white/8 pb-3.5">
        <PhLink :size="19" class="text-primary" />
        <h5 class="text-base font-semibold text-foreground">Project Links</h5>
      </div>

      <div class="flex flex-col gap-3 font-sans">
        <CommonExternalLink
          v-if="liveUrl"
          :href="liveUrl"
          :aria-label="`Visit live site for ${title}`"
          class="flex items-center justify-between w-full px-4 py-3 rounded-xl bg-primary text-white hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25 transition-all duration-300 group"
        >
          <span class="font-semibold text-sm">Launch Live Preview</span>
          <PhArrowUpRight :size="17" class="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </CommonExternalLink>

        <template v-if="githubFrontendUrl && githubBackendUrl">
          <CommonExternalLink
            :href="githubFrontendUrl"
            :aria-label="`View Frontend GitHub repo for ${title}`"
            class="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-border/20 dark:border-white/10 bg-background/60 dark:bg-background/40 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 group"
          >
            <div class="flex items-center gap-3">
              <PhGithubLogo :size="20" class="text-foreground/75 group-hover:text-primary transition-colors" />
              <span class="font-semibold text-sm text-foreground/85 group-hover:text-primary transition-colors">
                GitHub (Frontend)
              </span>
            </div>
            <PhArrowUpRight :size="15" class="text-foreground/45 group-hover:text-primary transition-colors" />
          </CommonExternalLink>

          <CommonExternalLink
            :href="githubBackendUrl"
            :aria-label="`View Backend GitHub repo for ${title}`"
            class="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-border/20 dark:border-white/10 bg-background/60 dark:bg-background/40 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 group"
          >
            <div class="flex items-center gap-3">
              <PhGithubLogo :size="20" class="text-foreground/75 group-hover:text-primary transition-colors" />
              <span class="font-semibold text-sm text-foreground/85 group-hover:text-primary transition-colors">
                GitHub (Backend)
              </span>
            </div>
            <PhArrowUpRight :size="15" class="text-foreground/45 group-hover:text-primary transition-colors" />
          </CommonExternalLink>
        </template>

        <CommonExternalLink
          v-else-if="githubFrontendUrl || githubBackendUrl"
          :href="githubFrontendUrl || githubBackendUrl || ''"
          :aria-label="`View GitHub repo for ${title}`"
          class="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-border/20 dark:border-white/10 bg-background/60 dark:bg-background/40 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 group"
        >
          <div class="flex items-center gap-3">
            <PhGithubLogo :size="20" class="text-foreground/75 group-hover:text-primary transition-colors" />
            <span class="font-semibold text-sm text-foreground/85 group-hover:text-primary transition-colors">
              GitHub Repository
            </span>
          </div>
          <PhArrowUpRight :size="15" class="text-foreground/45 group-hover:text-primary transition-colors" />
        </CommonExternalLink>
      </div>
    </div>

    <!-- Conversion Card -->
    <div
      class="rounded-2xl border border-primary/20 bg-primary/5 dark:bg-primary/8 p-6 space-y-3"
    >
      <h6 class="text-sm font-semibold text-foreground">Need something similar?</h6>
      <p class="text-xs text-foreground/70 leading-relaxed font-sans">
        Looking to build a custom web platform or storefront with clean architecture? Let's discuss your idea.
      </p>
      <NuxtLink
        to="/contact"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1 group"
      >
        <span>Start a conversation</span>
        <PhArrowRight :size="14" class="group-hover:translate-x-1 transition-transform" />
      </NuxtLink>
    </div>
  </aside>
</template>
