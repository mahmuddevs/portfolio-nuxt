<script lang="ts" setup>
import {
  PhArticle,
  PhCheckCircle,
  PhLightbulb,
  PhSparkle,
} from '@phosphor-icons/vue'

defineProps<{
  overview?: string
  challenges?: string
  solution?: string
  features?: string[]
}>()

const isHtml = (value?: string | null) => Boolean(value && /<[a-z][\s\S]*>/i.test(value))

const splitParagraphs = (value?: string | null) => {
  if (!value) return []
  return value
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
}
</script>

<template>
  <div class="space-y-6">
    <!-- Project Overview -->
    <section
      v-if="overview?.trim()"
      class="rounded-2xl border border-border/15 dark:border-white/8 bg-secondary/25 dark:bg-secondary/15 p-6 sm:p-8 space-y-4 backdrop-blur-xs"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20"
        >
          <PhArticle :size="20" />
        </div>
        <h3 class="text-xl sm:text-2xl font-bold text-foreground">Project Overview</h3>
      </div>

      <CommonSunEditorContent v-if="isHtml(overview)" :content="overview" class="text-foreground/80" />
      <div v-else class="space-y-3 text-sm sm:text-base text-foreground/80 leading-relaxed font-sans">
        <p v-for="(para, idx) in splitParagraphs(overview)" :key="idx">
          {{ para }}
        </p>
      </div>
    </section>

    <!-- The Challenge -->
    <section
      v-if="challenges?.trim()"
      class="rounded-2xl border border-border/15 dark:border-white/8 bg-secondary/25 dark:bg-secondary/15 p-6 sm:p-8 space-y-4 backdrop-blur-xs"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20"
        >
          <PhLightbulb :size="20" />
        </div>
        <h3 class="text-xl sm:text-2xl font-bold text-foreground">The Challenge</h3>
      </div>

      <CommonSunEditorContent v-if="isHtml(challenges)" :content="challenges" class="text-foreground/80" />
      <div v-else class="space-y-3 text-sm sm:text-base text-foreground/80 leading-relaxed font-sans">
        <p v-for="(para, idx) in splitParagraphs(challenges)" :key="idx">
          {{ para }}
        </p>
      </div>
    </section>

    <!-- The Solution -->
    <section
      v-if="solution?.trim()"
      class="rounded-2xl border border-border/15 dark:border-white/8 bg-secondary/25 dark:bg-secondary/15 p-6 sm:p-8 space-y-4 backdrop-blur-xs"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20"
        >
          <PhCheckCircle :size="20" />
        </div>
        <h3 class="text-xl sm:text-2xl font-bold text-foreground">The Solution</h3>
      </div>

      <CommonSunEditorContent v-if="isHtml(solution)" :content="solution" class="text-foreground/80" />
      <div v-else class="space-y-3 text-sm sm:text-base text-foreground/80 leading-relaxed font-sans">
        <p v-for="(para, idx) in splitParagraphs(solution)" :key="idx">
          {{ para }}
        </p>
      </div>
    </section>

    <!-- Key Architectural Features -->
    <section
      v-if="features && features.length > 0"
      class="rounded-2xl border border-border/15 dark:border-white/8 bg-secondary/25 dark:bg-secondary/15 p-6 sm:p-8 space-y-5 backdrop-blur-xs"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20"
        >
          <PhSparkle :size="20" />
        </div>
        <h3 class="text-xl sm:text-2xl font-bold text-foreground">Key Architectural Features</h3>
      </div>

      <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3 font-sans text-sm">
        <li
          v-for="feat in features"
          :key="feat"
          class="flex items-start gap-3 rounded-xl border border-border/15 dark:border-white/6 bg-background/60 dark:bg-background/40 px-4 py-3 text-foreground/85"
        >
          <PhCheckCircle :size="17" weight="duotone" class="text-primary mt-0.5 shrink-0" />
          <span class="leading-snug">{{ feat }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
