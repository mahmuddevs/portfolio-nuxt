<script lang="ts" setup>
import { PhHouse, PhFolderOpen } from '@phosphor-icons/vue'
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const isNotFound = computed(() => props.error?.statusCode === 404)

const handleRedirect = (path: string) => {
  clearError({ redirect: path })
}
</script>

<template>
  <div class="relative min-h-dvh flex items-center justify-center py-16 px-4 overflow-hidden bg-background text-foreground">
    <!-- Premium Backdrop Glow Accents matching the core theme -->
    <div
      class="absolute top-1/4 left-1/3 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none"
    />
    <div
      class="absolute bottom-1/4 right-1/3 translate-x-1/2 w-96 h-96 bg-accent/10 rounded-full blur-[120px] pointer-events-none"
    />

    <!-- Center Content Card -->
    <div
      class="relative z-10 max-w-xl w-full text-center space-y-8 p-8 md:p-12 rounded-2xl border border-border/10 dark:border-white/5 bg-background/50 dark:bg-secondary/10 backdrop-blur-xl shadow-2xl"
    >
      <!-- Big Visual Error Code Display -->
      <div class="relative select-none">
        <h1
          class="text-8xl sm:text-9xl md:text-[10rem] font-extrabold tracking-tighter bg-linear-to-r from-primary via-primary/80 to-accent bg-clip-text text-transparent leading-none drop-shadow-sm"
        >
          {{ error?.statusCode || 404 }}
        </h1>
        <div class="absolute inset-0 bg-primary/20 rounded-full blur-3xl opacity-30 pointer-events-none" />
      </div>

      <!-- Typography -->
      <div class="space-y-3">
        <h3 v-if="isNotFound">Page <span>Not Found</span></h3>
        <h3 v-else>Something <span>Went Wrong</span></h3>
        <p class="text-sm sm:text-base text-foreground/70 dark:text-foreground/60 max-w-md mx-auto leading-relaxed">
          {{
            isNotFound
              ? 'The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.'
              : error?.statusMessage || 'An unexpected error occurred. Please try again.'
          }}
        </p>
      </div>

      <!-- Call to Actions -->
      <div class="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
        <CommonButton type="primary" class="w-full sm:w-auto" @click="handleRedirect('/')">
          <template #preicon>
            <PhHouse :size="18" />
          </template>
          Back to Home
        </CommonButton>

        <CommonButton type="secondary" class="w-full sm:w-auto" @click="handleRedirect('/projects')">
          <template #preicon>
            <PhFolderOpen :size="18" />
          </template>
          View Projects
        </CommonButton>
      </div>
    </div>
  </div>
</template>
